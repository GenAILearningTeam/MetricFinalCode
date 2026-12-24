import React, { useEffect, useMemo, useState } from "react";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import styles from "./ThresholdMappingPage.module.css";

const DEFAULT_THRESHOLD = 0.6;

function createMetricThresholds(application, savedMapping) {
  const savedValues = new Map(
    (savedMapping?.metricThresholds || []).map(({ metric, value }) => [metric, value]),
  );
  return application.metrics.map((metric) => ({
    metric,
    value: savedValues.get(metric) ?? DEFAULT_THRESHOLD,
  }));
}

function getThresholdMessage(value) {
  if (value < 0.4) {
    return "Too low — consider a value between 0.4 and 0.8.";
  }
  if (value > 0.8) {
    return "Too high — consider a value between 0.4 and 0.8.";
  }
  return "Within the recommended range (0.4–0.8).";
}

function getThresholdRange(value) {
  if (value < 0.4) return "low";
  if (value > 0.8) return "high";
  return "recommended";
}

function ThresholdControl({ value, onChange, id, label }) {
  return (
    <div className={styles.applicationThreshold}>
      <div className={styles.sliderValue}>
        <output htmlFor={id}>{value.toFixed(2)}</output>
      </div>
      <input
        aria-label={label}
        id={id}
        max="1"
        min="0"
        onChange={(event) => onChange(Number(event.target.value))}
        step="0.01"
        style={{ "--threshold-progress": `${value * 100}%` }}
        type="range"
        value={value}
      />
      <div className={styles.sliderScale} aria-hidden="true">
        <span>0</span>
        <span>0.4</span>
        <span>0.8</span>
        <span>1</span>
      </div>
      <p className={styles.thresholdHint} data-range={getThresholdRange(value)}>
        {getThresholdMessage(value)}
      </p>
    </div>
  );
}

function ThresholdRows({ thresholds, onChange, idPrefix }) {
  return (
    <div className={styles.metricRows}>
      {thresholds.map(({ metric, value }) => (
        <div className={styles.metricRow} key={metric}>
          <div className={styles.metricHeader}>
            <label className={styles.metricName} htmlFor={`${idPrefix}-${metric}`}>
              {metric}
            </label>
            <output className={styles.metricValue} htmlFor={`${idPrefix}-${metric}`}>
              {value.toFixed(2)}
            </output>
          </div>
          <div className={styles.sliderField}>
            <input
              aria-label={`${metric} threshold value`}
              id={`${idPrefix}-${metric}`}
              max="1"
              min="0"
              onChange={(event) => onChange(metric, Number(event.target.value))}
              step="0.01"
              style={{ "--threshold-progress": `${value * 100}%` }}
              type="range"
              value={value}
            />
            <div className={styles.sliderScale} aria-hidden="true">
              <span>0</span>
              <span>0.4</span>
              <span>0.8</span>
              <span>1</span>
            </div>
            <p className={styles.thresholdHint} data-range={getThresholdRange(value)}>
              {getThresholdMessage(value)}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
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

export default function ThresholdMappingPage({
  applications,
  mappings,
  onSaveMapping,
  onRemoveMapping,
}) {
  const [selectedApplicationId, setSelectedApplicationId] = useState(applications[0]?.id || "");
  const [applicationThresholds, setApplicationThresholds] = useState({});
  const [thresholds, setThresholds] = useState([]);
  const [feedback, setFeedback] = useState("");
  const [feedbackStatus, setFeedbackStatus] = useState("");
  const [editingMapping, setEditingMapping] = useState(null);
  const [editApplicationThreshold, setEditApplicationThreshold] = useState(DEFAULT_THRESHOLD);
  const [editThresholds, setEditThresholds] = useState([]);
  const [editFeedback, setEditFeedback] = useState("");
  const [editFeedbackStatus, setEditFeedbackStatus] = useState("");
  const [mappingToDelete, setMappingToDelete] = useState(null);

  const selectedApplication = applications.find(
    (application) => application.id === selectedApplicationId,
  );
  const savedMappingByApplication = useMemo(
    () => new Map(mappings.map((mapping) => [mapping.applicationId, mapping])),
    [mappings],
  );
  const applicationThreshold = selectedApplication
    ? applicationThresholds[selectedApplication.id] ??
      savedMappingByApplication.get(selectedApplication.id)?.applicationThreshold ??
      DEFAULT_THRESHOLD
    : DEFAULT_THRESHOLD;

  useEffect(() => {
    if (!applications.some((application) => application.id === selectedApplicationId)) {
      setSelectedApplicationId(applications[0]?.id || "");
    }
  }, [applications, selectedApplicationId]);

  useEffect(() => {
    setThresholds(
      selectedApplication
        ? createMetricThresholds(
            selectedApplication,
            savedMappingByApplication.get(selectedApplication.id),
          )
        : [],
    );
  }, [selectedApplication, savedMappingByApplication]);

  function updateThreshold(currentThresholds, metric, value) {
    return currentThresholds.map((threshold) =>
      threshold.metric === metric ? { ...threshold, value } : threshold,
    );
  }

  function saveMapping(application, metricThresholds, isEditing = false) {
    const result = onSaveMapping({
      applicationId: application.id,
      applicationName: application.name,
      applicationThreshold: isEditing ? editApplicationThreshold : applicationThreshold,
      metricThresholds,
    });
    if (isEditing) {
      setEditFeedback(result.message);
      setEditFeedbackStatus(result.status);
      if (result.status === "success") setEditingMapping(null);
    } else {
      setFeedback(result.message);
      setFeedbackStatus(result.status);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (!selectedApplication) return;
    saveMapping(selectedApplication, thresholds);
  }

  function startEditing(mapping) {
    const application = applications.find((item) => item.id === mapping.applicationId);
    if (!application) {
      setFeedback("This application is no longer registered. Refresh the page and try again.");
      setFeedbackStatus("error");
      return;
    }
    setEditingMapping(mapping);
    setEditApplicationThreshold(mapping.applicationThreshold ?? DEFAULT_THRESHOLD);
    setEditThresholds(createMetricThresholds(application, mapping));
    setEditFeedback("");
    setEditFeedbackStatus("");
  }

  function handleDelete() {
    const result = onRemoveMapping(mappingToDelete.applicationId);
    setFeedback(result.message);
    setFeedbackStatus(result.status);
    if (result.status === "success") setMappingToDelete(null);
  }

  return (
    <div className={styles.page}>
      <h2 className={styles.pageTitle}>Threshold value Mapping</h2>
      <section className={styles.configCard} aria-labelledby="threshold-mapping-setup-title">
        <div className={styles.cardHeader}>
          <h3 id="threshold-mapping-setup-title" className={styles.cardTitle}>
            Metric mapping setup
          </h3>
        </div>

        <div className={styles.applicationControls}>
          <label className={styles.applicationField}>
            <span>Target Application Name</span>
            <select
              disabled={applications.length === 0}
              onChange={(event) => {
                setSelectedApplicationId(event.target.value);
                setFeedback("");
                setFeedbackStatus("");
              }}
              value={selectedApplicationId}
            >
              {applications.length === 0 ? (
                <option value="">No registered applications</option>
              ) : (
                applications.map((application) => (
                  <option key={application.id} value={application.id}>
                    {application.name}
                  </option>
                ))
              )}
            </select>
          </label>
          {selectedApplication && (
            <ThresholdControl
              id="application-threshold"
              label="Application threshold value"
              onChange={(value) => {
                if (!selectedApplication) return;
                setApplicationThresholds((current) => ({
                  ...current,
                  [selectedApplication.id]: value,
                }));
              }}
              value={applicationThreshold}
            />
          )}
        </div>

        {selectedApplication ? (
          thresholds.length > 0 ? (
            <form onSubmit={handleSubmit}>
              <h4 className={styles.sectionTitle}>Metric Thresholds</h4>
              <ThresholdRows
                idPrefix="threshold"
                onChange={(metric, value) =>
                  setThresholds((current) => updateThreshold(current, metric, value))
                }
                thresholds={thresholds}
              />
              <div className={styles.submitRow}>
                <p className={styles.feedback} data-status={feedbackStatus} aria-live="polite">
                  {feedback}
                </p>
                <button className={styles.submitButton} type="submit">Submit</button>
              </div>
            </form>
          ) : (
            <p className={styles.emptyState}>This application has no evaluation metrics selected.</p>
          )
        ) : (
          <p className={styles.emptyState}>Register an application to configure metric thresholds.</p>
        )}
      </section>

      <section className={styles.configuredCard} aria-labelledby="configured-thresholds-title">
        <div className={styles.configuredHeader}>
          <h3 id="configured-thresholds-title" className={styles.cardTitle}>
            Configured Applications
          </h3>
        </div>
        {mappings.length === 0 ? (
          <p className={styles.emptyState}>Submitted threshold mappings will appear here.</p>
        ) : (
          <ul className={styles.mappingList}>
            {[...mappings].reverse().map((mapping) => (
              <li className={styles.mappingItem} key={mapping.applicationId}>
                <div className={styles.mappingSummary}>
                  <strong>{mapping.applicationName}</strong>
                  <span>
                    Application threshold: {(mapping.applicationThreshold ?? DEFAULT_THRESHOLD).toFixed(2)}
                  </span>
                </div>
                <div className={styles.actions}>
                  <button
                    aria-label={`Edit threshold mapping for ${mapping.applicationName}`}
                    className={styles.editButton}
                    onClick={() => startEditing(mapping)}
                    title={`Edit threshold mapping for ${mapping.applicationName}`}
                    type="button"
                  >
                    <EditIcon />
                  </button>
                  <button
                    aria-label={`Delete threshold mapping for ${mapping.applicationName}`}
                    className={styles.deleteButton}
                    onClick={() => setMappingToDelete(mapping)}
                    title={`Delete threshold mapping for ${mapping.applicationName}`}
                    type="button"
                  >
                    <DeleteIcon />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {editingMapping && (
        <div className={styles.modalBackdrop}>
          <section
            aria-labelledby="edit-threshold-mapping-title"
            aria-modal="true"
            className={styles.editDialog}
            role="dialog"
          >
            <header className={styles.dialogHeader}>
              <div>
                <h3 id="edit-threshold-mapping-title" className={styles.cardTitle}>
                  {editingMapping.applicationName}
                </h3>
                <p>Adjust metric threshold values and save the mapping.</p>
              </div>
              <button
                aria-label="Close threshold mapping editor"
                className={styles.closeDialogButton}
                onClick={() => setEditingMapping(null)}
                type="button"
              >
                ×
              </button>
            </header>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                saveMapping(editingMapping, editThresholds, true);
              }}
            >
              <ThresholdControl
                id="edit-application-threshold"
                label="Application threshold value"
                onChange={setEditApplicationThreshold}
                value={editApplicationThreshold}
              />
              <ThresholdRows
                idPrefix="edit-threshold"
                onChange={(metric, value) =>
                  setEditThresholds((current) => updateThreshold(current, metric, value))
                }
                thresholds={editThresholds}
              />
              <div className={styles.dialogFooter}>
                <p className={styles.feedback} data-status={editFeedbackStatus} aria-live="polite">
                  {editFeedback}
                </p>
                <div className={styles.dialogActions}>
                  <button
                    className={styles.cancelButton}
                    onClick={() => setEditingMapping(null)}
                    type="button"
                  >
                    Cancel
                  </button>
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
          onConfirm={handleDelete}
          title="Are you sure you want to delete?"
        />
      )}
    </div>
  );
}
