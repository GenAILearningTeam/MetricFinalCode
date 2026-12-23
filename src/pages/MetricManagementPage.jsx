import React, { useState } from "react";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import styles from "./MetricManagementPage.module.css";

const emptyMetric = () => ({ name: "", description: "", parameters: [""] });

function MetricFields({ metric, onChange, onAddParameter, onRemoveParameter, prefix }) {
  return (
    <>
      <label className={styles.field}>
        <span>Metric Name <b>*</b></span>
        <input
          onChange={(event) => onChange("name", event.target.value)}
          placeholder="e.g. Toxicity"
          required
          value={metric.name}
        />
      </label>
      <label className={styles.field}>
        <span>Description</span>
        <input
          onChange={(event) => onChange("description", event.target.value)}
          placeholder="Describe what this metric evaluates"
          value={metric.description}
        />
      </label>
      <div className={styles.parametersField}>
        <div className={styles.fieldHeading}>
          <span>Required Parameters <b>*</b></span>
          <button className={styles.addParameterButton} onClick={onAddParameter} type="button">+ Add Parameter</button>
        </div>
        <div className={styles.parameterList}>
          {metric.parameters.map((parameter, index) => (
            <div className={styles.parameterRow} key={`${prefix}-${index}`}>
              <input
                aria-label={`Required parameter ${index + 1}`}
                onChange={(event) => onChange("parameters", metric.parameters.map((current, currentIndex) =>
                  currentIndex === index ? event.target.value : current,
                ))}
                placeholder="e.g. llm_response"
                required
                value={parameter}
              />
              <button
                aria-label={`Remove parameter ${index + 1}`}
                className={styles.removeParameterButton}
                disabled={metric.parameters.length === 1}
                onClick={() => onRemoveParameter(index)}
                title="Remove parameter"
                type="button"
              >
                −
              </button>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

export default function MetricManagementPage({ metrics, onAddMetric, onUpdateMetric, onDeleteMetric }) {
  const [newMetric, setNewMetric] = useState(emptyMetric);
  const [editingMetric, setEditingMetric] = useState(null);
  const [editMetric, setEditMetric] = useState(emptyMetric);
  const [metricToDelete, setMetricToDelete] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [feedbackStatus, setFeedbackStatus] = useState("");
  const [editFeedback, setEditFeedback] = useState("");
  const [editFeedbackStatus, setEditFeedbackStatus] = useState("");

  function updateForm(setter, field, value) {
    setter((current) => ({ ...current, [field]: value }));
  }

  function addParameter(setter) {
    setter((current) => ({ ...current, parameters: [...current.parameters, ""] }));
  }

  function removeParameter(setter, index) {
    setter((current) => ({
      ...current,
      parameters: current.parameters.filter((_, parameterIndex) => parameterIndex !== index),
    }));
  }

  function normalize(metric) {
    return {
      name: metric.name.trim(),
      description: metric.description.trim(),
      parameters: metric.parameters.map((parameter) => parameter.trim()).filter(Boolean),
    };
  }

  function submitNewMetric(event) {
    event.preventDefault();
    const result = onAddMetric(normalize(newMetric));
    setFeedback(result.message);
    setFeedbackStatus(result.status);
    if (result.status === "success") setNewMetric(emptyMetric());
  }

  function openEdit(metric) {
    setEditingMetric(metric);
    setEditMetric({ name: metric.name, description: metric.description, parameters: [...metric.parameters] });
    setEditFeedback("");
    setEditFeedbackStatus("");
  }

  function submitEdit(event) {
    event.preventDefault();
    const result = onUpdateMetric(editingMetric.id, normalize(editMetric));
    setEditFeedback(result.message);
    setEditFeedbackStatus(result.status);
    if (result.status === "success") setEditingMetric(null);
  }

  function confirmDelete() {
    const result = onDeleteMetric(metricToDelete.id);
    setFeedback(result.message);
    setFeedbackStatus(result.status);
    setMetricToDelete(null);
  }

  return (
    <section aria-label="Metric management" className={styles.page}>
      <h2 className={styles.pageTitle}>Metric Management</h2>

      <section aria-labelledby="add-metric-title" className={styles.formCard}>
        <h3 className={styles.cardTitle} id="add-metric-title">Add New Metric</h3>
        <form className={styles.form} onSubmit={submitNewMetric}>
          <MetricFields
            metric={newMetric}
            onAddParameter={() => addParameter(setNewMetric)}
            onChange={(field, value) => updateForm(setNewMetric, field, value)}
            onRemoveParameter={(index) => removeParameter(setNewMetric, index)}
            prefix="new"
          />
          <div className={styles.formFooter}>
            <p aria-live="polite" className={`${styles.feedback} ${styles[feedbackStatus]}`}>{feedback}</p>
            <button className={styles.saveButton} type="submit">Save Metric</button>
          </div>
        </form>
      </section>

      <section aria-labelledby="metrics-list-title" className={styles.listCard}>
        <header className={styles.listHeader}>
          <h3 className={styles.cardTitle} id="metrics-list-title">Metrics List</h3>
          <span>{metrics.length} {metrics.length === 1 ? "metric" : "metrics"}</span>
        </header>
        {metrics.length === 0 ? (
          <p className={styles.emptyState}>Added metrics will appear here.</p>
        ) : (
          <div className={styles.tableScroller}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Actions</th>
                  <th scope="col">Metric Name</th>
                  <th scope="col">Description</th>
                  <th scope="col">Required Parameters</th>
                </tr>
              </thead>
              <tbody>
                {metrics.map((metric) => (
                  <tr key={metric.id}>
                    <td>
                      <div className={styles.rowActions}>
                        <button aria-label={`Edit ${metric.name}`} className={styles.iconButton} onClick={() => openEdit(metric)} title={`Edit ${metric.name}`} type="button">
                          <svg aria-hidden="true" fill="none" height="18" viewBox="0 0 24 24" width="18"><path d="m14 5 5 5M4 20l4.2-.9L19 8.3a2.1 2.1 0 0 0-3-3L5.2 16.1 4 20Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" /></svg>
                        </button>
                        <button aria-label={`Delete ${metric.name}`} className={`${styles.iconButton} ${styles.deleteButton}`} onClick={() => setMetricToDelete(metric)} title={`Delete ${metric.name}`} type="button">
                          <svg aria-hidden="true" fill="none" height="18" viewBox="0 0 24 24" width="18"><path d="M4 7h16M10 11v6m4-6v6M5.5 7l1 13h11l1-13M9 7V4h6v3" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" /></svg>
                        </button>
                      </div>
                    </td>
                    <td className={styles.metricName}>{metric.name}</td>
                    <td>{metric.description || "—"}</td>
                    <td>
                      <div className={styles.parameterTags}>
                        {metric.parameters.map((parameter) => <span key={parameter}>{parameter}</span>)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {editingMetric && (
        <div className={styles.modalBackdrop}>
          <section aria-labelledby="edit-metric-title" aria-modal="true" className={styles.editDialog} role="dialog">
            <header className={styles.dialogHeader}>
              <div>
                <h3 className={styles.cardTitle} id="edit-metric-title">Edit Metric</h3>
                <p>Update the metric definition and required parameters.</p>
              </div>
              <button aria-label="Close metric editor" className={styles.closeButton} onClick={() => setEditingMetric(null)} type="button">×</button>
            </header>
            <form className={styles.editForm} onSubmit={submitEdit}>
              <MetricFields
                metric={editMetric}
                onAddParameter={() => addParameter(setEditMetric)}
                onChange={(field, value) => updateForm(setEditMetric, field, value)}
                onRemoveParameter={(index) => removeParameter(setEditMetric, index)}
                prefix={`edit-${editingMetric.id}`}
              />
              <div className={styles.formFooter}>
                <p aria-live="polite" className={`${styles.feedback} ${styles[editFeedbackStatus]}`}>{editFeedback}</p>
                <div className={styles.dialogActions}>
                  <button className={styles.cancelButton} onClick={() => setEditingMetric(null)} type="button">Cancel</button>
                  <button className={styles.saveButton} type="submit">Save Changes</button>
                </div>
              </div>
            </form>
          </section>
        </div>
      )}

      {metricToDelete && (
        <ConfirmDialog
          cancelLabel="No"
          centered
          confirmLabel="Yes"
          description={metricToDelete.name}
          emphasizeDescription
          onCancel={() => setMetricToDelete(null)}
          onConfirm={confirmDelete}
          title="Are you sure you want to delete?"
        />
      )}
    </section>
  );
}