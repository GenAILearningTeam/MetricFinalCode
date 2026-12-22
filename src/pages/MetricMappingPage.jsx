import React, { useEffect, useMemo, useState } from "react";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import styles from "./MetricMappingPage.module.css";

const SOURCE_RESPONSE_VALUE = "ai response value";
const GROUND_TRUTH_VALUE = "groundtruth value";
const CONFIGURED_APPLICATIONS_PER_PAGE = 3;

const METRICS_WITHOUT_GROUND_TRUTH = new Set([
  "toxicity",
  "pii",
  "pii data",
  "bias",
  "sentiment analysis",
  "sentiment",
]);

const METRIC_LABELS = {
  PII: "PII Data",
  Bias: "Bias & Fairness",
  Hallucination: "Hallucination Rate",
  "Prompt Injection": "Injector Attack",
};

function getMetricLabel(metric) {
  return METRIC_LABELS[metric] || metric;
}

function needsGroundTruth(metric) {
  return !METRICS_WITHOUT_GROUND_TRUTH.has(metric.trim().toLocaleLowerCase());
}

function createMetricMappings(application, savedMapping) {
  const savedByMetric = new Map(
    (savedMapping?.metricMappings || []).map((mapping) => [mapping.metric, mapping]),
  );
  return application.metrics.map((metric) => {
    const saved = savedByMetric.get(metric);
    return {
      metric,
      responseKey: saved?.responseKey ? SOURCE_RESPONSE_VALUE : "",
      groundTruthKey: saved?.groundTruthKey ? GROUND_TRUTH_VALUE : "",
    };
  });
}

function EditIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="18" viewBox="0 0 24 24" width="18">
      <path
        d="m14 5 5 5M4 20l4.2-.9L19 8.3a2.1 2.1 0 0 0-3-3L5.2 16.1 4 20Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}

function DeleteIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="18" viewBox="0 0 24 24" width="18">
      <path
        d="M4 7h16M10 11v6m4-6v6M5.5 7l1 13h11l1-13M9 7V4h6v3"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}

export default function MetricMappingPage({
  applications,
  mappings,
  onSaveMapping,
  onRemoveMapping,
}) {
  const [selectedApplicationId, setSelectedApplicationId] = useState(
    applications[applications.length - 1]?.id || "",
  );
  const [metricMappings, setMetricMappings] = useState([]);
  const [feedback, setFeedback] = useState("");
  const [feedbackStatus, setFeedbackStatus] = useState("");
  const [filter, setFilter] = useState("");
  const [editingMapping, setEditingMapping] = useState(null);
  const [editMetricMappings, setEditMetricMappings] = useState([]);
  const [editFeedback, setEditFeedback] = useState("");
  const [editFeedbackStatus, setEditFeedbackStatus] = useState("");
  const [configuredPage, setConfiguredPage] = useState(1);
  const [mappingToDelete, setMappingToDelete] = useState(null);

  const selectedApplication = applications.find(
    (application) => application.id === selectedApplicationId,
  );
  const savedMappingByApplication = useMemo(
    () => new Map(mappings.map((mapping) => [mapping.applicationId, mapping])),
    [mappings],
  );
  const filteredMappings = [...mappings].reverse().filter((mapping) =>
    mapping.applicationName.toLocaleLowerCase().includes(filter.trim().toLocaleLowerCase()),
  );
  const configuredPageCount = Math.ceil(filteredMappings.length / CONFIGURED_APPLICATIONS_PER_PAGE);
  const visibleConfiguredPage = Math.min(configuredPage, Math.max(configuredPageCount, 1));
  const visibleMappings = filteredMappings.slice(
    (visibleConfiguredPage - 1) * CONFIGURED_APPLICATIONS_PER_PAGE,
    visibleConfiguredPage * CONFIGURED_APPLICATIONS_PER_PAGE,
  );

  useEffect(() => {
    if (!selectedApplication) {
      setMetricMappings([]);
      return;
    }
    setMetricMappings(
      createMetricMappings(
        selectedApplication,
        savedMappingByApplication.get(selectedApplication.id),
      ),
    );
  }, [selectedApplication, savedMappingByApplication]);

  function selectApplication(applicationId) {
    setSelectedApplicationId(applicationId);
    setFeedback("");
    setFeedbackStatus("");
  }

  function updateMapping(metric, field, value) {
    setMetricMappings((current) =>
      current.map((mapping) =>
        mapping.metric === metric ? { ...mapping, [field]: value } : mapping,
      ),
    );
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (!selectedApplication) {
      setFeedback("Register an application before configuring metric mappings.");
      setFeedbackStatus("error");
      return;
    }

    const incomplete = metricMappings.some(
      (mapping) =>
        !mapping.responseKey ||
        (needsGroundTruth(mapping.metric) && !mapping.groundTruthKey),
    );
    if (incomplete) {
      setFeedback("Select the required response keys for every metric.");
      setFeedbackStatus("error");
      return;
    }

    const result = onSaveMapping({
      applicationId: selectedApplication.id,
      applicationName: selectedApplication.name,
      metricMappings,
    });
    setFeedback(result.message);
    setFeedbackStatus(result.status);
  }

  function handleEdit(mapping) {
    setEditingMapping(mapping);
    setEditMetricMappings([...mapping.metricMappings]);
    setEditFeedback("");
    setEditFeedbackStatus("");
  }

  function updateEditMapping(metric, field, value) {
    setEditMetricMappings((current) =>
      current.map((mapping) =>
        mapping.metric === metric ? { ...mapping, [field]: value } : mapping,
      ),
    );
  }

  function closeEditDialog() {
    setEditingMapping(null);
    setEditMetricMappings([]);
    setEditFeedback("");
    setEditFeedbackStatus("");
  }

  function handleConfirmDeleteMapping() {
    const result = onRemoveMapping(mappingToDelete.applicationId);
    setFeedback(result.message);
    setFeedbackStatus(result.status);
    setMappingToDelete(null);
  }

  function handleEditSubmit(event) {
    event.preventDefault();
    if (!editingMapping) return;

    const incomplete = editMetricMappings.some(
      (mapping) =>
        !mapping.responseKey ||
        (needsGroundTruth(mapping.metric) && !mapping.groundTruthKey),
    );
    if (incomplete) {
      setEditFeedback("Select the required response keys for every metric.");
      setEditFeedbackStatus("error");
      return;
    }

    const result = onSaveMapping({
      ...editingMapping,
      metricMappings: editMetricMappings,
    });
    setEditFeedback(result.message);
    setEditFeedbackStatus(result.status);
    if (result.status === "success") {
      closeEditDialog();
    }
  }

  return (
    <div className={styles.page}>
      <h2 className={styles.pageTitle}>Data Mapping Configuration</h2>
      <section className={styles.configCard} aria-labelledby="mapping-setup-title">
        <div className={styles.cardHeader}>
          <h3 id="mapping-setup-title" className={styles.cardTitle}>Field Mapping Setup</h3>
          {selectedApplication && (
            <span className={styles.metricCount}>{selectedApplication.metrics.length} Metrics Active</span>
          )}
        </div>

        <label className={styles.applicationField}>
          <span>Target Application Name <b>*</b></span>
          <select
            disabled={applications.length === 0}
            onChange={(event) => selectApplication(event.target.value)}
            value={selectedApplicationId}
          >
            {applications.length === 0 ? (
              <option value="">No registered applications</option>
            ) : (
              applications.map((application) => (
                <option key={application.id} value={application.id}>{application.name}</option>
              ))
            )}
          </select>
        </label>

        {selectedApplication ? (
          <>
            <h4 className={styles.sectionTitle}>Metric Mappings Configuration</h4>
            <form onSubmit={handleSubmit}>
              <div className={styles.metricRows}>
                {metricMappings.map((mapping) => (
                  <div className={styles.metricRow} key={mapping.metric}>
                    <label className={styles.metricName} htmlFor={`response-${mapping.metric}`}>
                      {getMetricLabel(mapping.metric)}
                    </label>
                    <select
                      id={`response-${mapping.metric}`}
                      onChange={(event) => updateMapping(mapping.metric, "responseKey", event.target.value)}
                      required
                      value={mapping.responseKey}
                    >
                      <option value="">Source Response Key...</option>
                      <option value={SOURCE_RESPONSE_VALUE}>{SOURCE_RESPONSE_VALUE}</option>
                    </select>
                    {needsGroundTruth(mapping.metric) ? (
                      <select
                        aria-label={`${getMetricLabel(mapping.metric)} groundtruth key`}
                        onChange={(event) => updateMapping(mapping.metric, "groundTruthKey", event.target.value)}
                        required
                        value={mapping.groundTruthKey}
                      >
                        <option value="">Groundtruth Key...</option>
                        <option value={GROUND_TRUTH_VALUE}>{GROUND_TRUTH_VALUE}</option>
                      </select>
                    ) : null}
                  </div>
                ))}
              </div>
              {metricMappings.length > 0 ? (
                <div className={styles.submitRow}>
                  <p className={styles.feedback} data-status={feedbackStatus} aria-live="polite">{feedback}</p>
                  <button className={styles.submitButton} type="submit">Submit</button>
                </div>
              ) : (
                <p className={styles.emptyState}>This application has no evaluation metrics selected.</p>
              )}
            </form>
          </>
        ) : (
          <p className={styles.emptyState}>
            Register an application first. Only its selected evaluation metrics will be available here.
          </p>
        )}
      </section>

      <section className={styles.configuredCard} aria-labelledby="configured-applications-title">
        <div className={styles.configuredHeader}>
          <h3 id="configured-applications-title" className={styles.cardTitle}>Configured Applications</h3>
          <input
            aria-label="Filter configured applications"
            className={styles.filterInput}
            onChange={(event) => {
              setFilter(event.target.value);
              setConfiguredPage(1);
            }}
            placeholder="Filter active apps..."
            type="search"
            value={filter}
          />
        </div>
        {visibleMappings.length === 0 ? (
          <p className={styles.emptyState}>
            {mappings.length === 0
              ? "Saved metric mappings will appear here."
              : "No configured applications match your filter."}
          </p>
        ) : (
          <ul className={styles.mappingList}>
            {visibleMappings.map((mapping) => (
              <li className={styles.mappingItem} key={mapping.applicationId}>
                <div>
                  <strong>{mapping.applicationName}</strong>
                  <span>{mapping.metricMappings.length} mapped metrics</span>
                </div>
                <div className={styles.actions}>
                  <button
                    aria-label={`Edit mapping for ${mapping.applicationName}`}
                    className={styles.editButton}
                    onClick={() => handleEdit(mapping)}
                    title={`Edit mapping for ${mapping.applicationName}`}
                    type="button"
                  >
                    <EditIcon />
                  </button>
                  <button
                    aria-label={`Delete mapping for ${mapping.applicationName}`}
                    className={styles.deleteButton}
                    onClick={() => setMappingToDelete(mapping)}
                    title={`Delete mapping for ${mapping.applicationName}`}
                    type="button"
                  >
                    <DeleteIcon />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {configuredPageCount > 1 && (
          <nav className={styles.pagination} aria-label="Configured applications pages">
            <span className={styles.pageSummary}>
              Showing {(visibleConfiguredPage - 1) * CONFIGURED_APPLICATIONS_PER_PAGE + 1}–
              {Math.min(visibleConfiguredPage * CONFIGURED_APPLICATIONS_PER_PAGE, filteredMappings.length)} of {filteredMappings.length}
            </span>
            <div className={styles.pageControls}>
              <button
                className={styles.pageButton}
                disabled={visibleConfiguredPage === 1}
                onClick={() => setConfiguredPage(visibleConfiguredPage - 1)}
                type="button"
              >
                Previous
              </button>
              <span className={styles.pageNumber} aria-current="page">
                Page {visibleConfiguredPage} of {configuredPageCount}
              </span>
              <button
                className={styles.pageButton}
                disabled={visibleConfiguredPage === configuredPageCount}
                onClick={() => setConfiguredPage(visibleConfiguredPage + 1)}
                type="button"
              >
                Next
              </button>
            </div>
          </nav>
        )}
      </section>
      {editingMapping && (
        <div className={styles.modalBackdrop}>
          <section
            aria-labelledby="edit-mapping-title"
            aria-modal="true"
            className={styles.editDialog}
            role="dialog"
          >
            <header className={styles.dialogHeader}>
              <div>
                <h3 id="edit-mapping-title" className={styles.cardTitle}>{editingMapping.applicationName}</h3>
                <p>Update metric keys and save the mapping.</p>
              </div>
              <button
                aria-label="Close metric mapping editor"
                className={styles.closeDialogButton}
                onClick={closeEditDialog}
                type="button"
              >
                ×
              </button>
            </header>
            <form onSubmit={handleEditSubmit}>
              <div className={styles.metricRows}>
                {editMetricMappings.map((mapping) => (
                  <div className={styles.metricRow} key={mapping.metric}>
                    <span className={styles.metricName}>{getMetricLabel(mapping.metric)}</span>
                    <select
                      aria-label={`${getMetricLabel(mapping.metric)} source response key`}
                      onChange={(event) => updateEditMapping(mapping.metric, "responseKey", event.target.value)}
                      required
                      value={mapping.responseKey}
                    >
                      <option value="">Source Response Key...</option>
                      <option value={SOURCE_RESPONSE_VALUE}>{SOURCE_RESPONSE_VALUE}</option>
                    </select>
                    {needsGroundTruth(mapping.metric) ? (
                      <select
                        aria-label={`${getMetricLabel(mapping.metric)} groundtruth key`}
                        onChange={(event) => updateEditMapping(mapping.metric, "groundTruthKey", event.target.value)}
                        required
                        value={mapping.groundTruthKey}
                      >
                        <option value="">Groundtruth Key...</option>
                        <option value={GROUND_TRUTH_VALUE}>{GROUND_TRUTH_VALUE}</option>
                      </select>
                    ) : null}
                  </div>
                ))}
              </div>
              <div className={styles.dialogFooter}>
                <p className={styles.feedback} data-status={editFeedbackStatus} aria-live="polite">
                  {editFeedback}
                </p>
                <div className={styles.dialogActions}>
                  <button className={styles.cancelButton} onClick={closeEditDialog} type="button">Cancel</button>
                  <button className={styles.submitButton} type="submit">Save Changes</button>
                </div>
              </div>
            </form>
          </section>
        </div>
      )}
      {mappingToDelete && (
        <ConfirmDialog
          cancelLabel="No"
          centered
          confirmLabel="Yes"
          description={mappingToDelete.applicationName}
          emphasizeDescription
          onCancel={() => setMappingToDelete(null)}
          onConfirm={handleConfirmDeleteMapping}
          title="Are you sure you want to delete?"
        />
      )}
    </div>
  );
}
