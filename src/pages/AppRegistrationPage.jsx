import React, { useState } from "react";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import styles from "./AppRegistrationPage.module.css";

const officers = ["Dr. Rajesh Kumar", "Dr. Ananya Sharma", "Dr. Amit Verma"];
const productOwners = ["Deepak Patil", "Priya Singh", "Rahul Mehta"];
const validators = ["Aarav Mehta", "Neha Kapoor", "Vikram Rao"];
const evaluationMetrics = [
  "Hallucination",
  "PII",
  "Toxicity",
  "Bias",
  "Exact Match",
  "Refusal",
  "Relevance to Prompt",
  "Sentiment Analysis",
  "BLEU Score",
  "ROUGE-L",
  "METEOR",
  "SARI",
  "QA Accuracy",
  "Summarization Accuracy",
  "Prompt Injection",
];
const APPLICATIONS_PER_PAGE = 3;

const createEmptyForm = () => ({
  name: "",
  description: "",
  apiEndpoint: "",
  requestPayload: "",
  aiOfficer: "",
  productOwner: "",
  validator: "",
  metrics: [],
});

function validateApplication(form) {
  if (
    !form.name.trim() ||
    !form.apiEndpoint.trim() ||
    !form.requestPayload.trim() ||
    !form.aiOfficer ||
    !form.productOwner ||
    !form.validator
  ) {
    return "Complete all required fields before saving.";
  }

  const descriptionLength = form.description.trim().length;
  if (descriptionLength < 40 || descriptionLength > 1000) {
    return "App description must be between 40 and 1000 characters.";
  }

  try {
    const endpoint = new URL(form.apiEndpoint);
    if (endpoint.protocol !== "http:" && endpoint.protocol !== "https:") {
      return "Enter a valid API endpoint URL.";
    }
  } catch {
    return "Enter a valid API endpoint URL.";
  }

  try {
    const payload = JSON.parse(form.requestPayload);
    if (!payload || Array.isArray(payload) || typeof payload !== "object") {
      return "Enter a valid JSON object for the request payload.";
    }
  } catch {
    return "Enter a valid JSON object for the request payload.";
  }

  if (form.metrics.length === 0) {
    return "Select at least one evaluation metric.";
  }

  return "";
}

function normalizeApplicationForm(form) {
  return {
    ...form,
    name: form.name.trim(),
    description: form.description.trim(),
    apiEndpoint: form.apiEndpoint.trim(),
    requestPayload: form.requestPayload.trim(),
  };
}

export default function AppRegistrationPage({
  applications,
  onRegister,
  onUpdate,
  onRemove,
  isAdmin = false,
  onUpdateAdmin,
  onRemoveAdmin,
}) {
  const [form, setForm] = useState(createEmptyForm);
  const [editForm, setEditForm] = useState(createEmptyForm);
  const [editingApplicationId, setEditingApplicationId] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [feedbackStatus, setFeedbackStatus] = useState("");
  const [editFeedback, setEditFeedback] = useState("");
  const [metricsOpen, setMetricsOpen] = useState(false);
  const [editMetricsOpen, setEditMetricsOpen] = useState(false);
  const [applicationToDelete, setApplicationToDelete] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [adminSearch, setAdminSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const filteredApplications = isAdmin
    ? applications.filter((application) => {
        const query = adminSearch.trim().toLocaleLowerCase();
        const matchesSearch = !query || [
          application.name,
          application.description,
          application.registeredBy,
          application.aiOfficer,
          application.productOwner,
          application.validator,
        ].some((value) => String(value || "").toLocaleLowerCase().includes(query));
        const matchesStatus = statusFilter === "All" || (application.status || "Pending") === statusFilter;
        return matchesSearch && matchesStatus;
      })
    : applications;
  const pageCount = Math.ceil(filteredApplications.length / APPLICATIONS_PER_PAGE);
  const visiblePage = Math.min(currentPage, Math.max(pageCount, 1));
  const newestFirstApplications = [...filteredApplications].reverse();
  const visibleApplications = newestFirstApplications.slice(
    (visiblePage - 1) * APPLICATIONS_PER_PAGE,
    visiblePage * APPLICATIONS_PER_PAGE,
  );

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function toggleMetric(metric) {
    setForm((current) => ({
      ...current,
      metrics: current.metrics.includes(metric)
        ? current.metrics.filter((selected) => selected !== metric)
        : [...current.metrics, metric],
    }));
  }

  function toggleEditMetric(metric) {
    setEditForm((current) => ({
      ...current,
      metrics: current.metrics.includes(metric)
        ? current.metrics.filter((selected) => selected !== metric)
        : [...current.metrics, metric],
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    if (!formElement.reportValidity()) return;

    const validationMessage = validateApplication(form);
    if (validationMessage) {
      setFeedback(validationMessage);
      setFeedbackStatus("error");
      return;
    }

    const result = onRegister(normalizeApplicationForm(form));
    setFeedback(result.message);
    setFeedbackStatus(result.status);
    if (result.status === "success") {
      setCurrentPage(1);
      setForm(createEmptyForm());
      setMetricsOpen(false);
    }
  }

  function openEditDialog(application) {
    setEditForm({
      name: application.name,
      description: application.description,
      apiEndpoint: application.apiEndpoint,
      requestPayload: application.requestPayload,
      aiOfficer: application.aiOfficer,
      productOwner: application.productOwner,
      validator: application.validator || "",
      metrics: [...application.metrics],
      status: application.status || "Pending",
      comment: application.comment || "NA",
    });
    setEditingApplicationId(application.id);
    setEditFeedback("");
    setEditMetricsOpen(false);
  }

  function closeEditDialog() {
    setEditingApplicationId(null);
    setEditMetricsOpen(false);
    setEditFeedback("");
  }

  function handleEditSubmit(event) {
    event.preventDefault();
    if (!event.currentTarget.reportValidity()) return;

    const validationMessage = validateApplication(editForm);
    if (validationMessage) {
      setEditFeedback(validationMessage);
      return;
    }

    const application = applications.find((item) => item.id === editingApplicationId);
    const result = isAdmin
      ? onUpdateAdmin(application, normalizeApplicationForm(editForm))
      : onUpdate(editingApplicationId, normalizeApplicationForm(editForm));
    setEditFeedback(result.message);
    if (result.status === "success") {
      closeEditDialog();
      setCurrentPage(1);
    }
  }

  function handleConfirmDeleteApplication() {
    const result = isAdmin
      ? onRemoveAdmin(applicationToDelete)
      : onRemove(applicationToDelete.id);
    setFeedback(result.message);
    setFeedbackStatus(result.status);
    setApplicationToDelete(null);
  }

  return (
    <div className={styles.page}>
      <h2 className={styles.pageTitle}>{isAdmin ? "Applications" : "Application Registration"}</h2>
      {!isAdmin && <section className={styles.formCard} aria-labelledby="registration-form-title">
        <h3 id="registration-form-title" className={styles.cardTitle}>Register New Application</h3>
        <form className={styles.form} onSubmit={handleSubmit}>
          <label className={styles.field}>
            <span>Application Name <b>*</b></span>
            <input
              autoComplete="off"
              maxLength={100}
              name="name"
              onChange={updateField}
              placeholder="e.g. ADITI"
              required
              value={form.name}
            />
          </label>

          <label className={styles.field}>
            <span>Responsible AI Officer <b>*</b></span>
            <select name="aiOfficer" onChange={updateField} required value={form.aiOfficer}>
              <option value="">Select Officer</option>
              {officers.map((officer) => <option key={officer} value={officer}>{officer}</option>)}
            </select>
          </label>

          <label className={styles.field}>
            <span>Product Owner <b>*</b></span>
            <select name="productOwner" onChange={updateField} required value={form.productOwner}>
              <option value="">Select Owner</option>
              {productOwners.map((owner) => <option key={owner} value={owner}>{owner}</option>)}
            </select>
          </label>

          <label className={styles.field}>
            <span>Validator <b>*</b></span>
            <select name="validator" onChange={updateField} required value={form.validator}>
              <option value="">Select Validator</option>
              {validators.map((validator) => <option key={validator} value={validator}>{validator}</option>)}
            </select>
          </label>

          <label className={`${styles.field} ${styles.spanTwo}`}>
            <span className={styles.labelRow}>
              <span>App Description <b>*</b></span>
              <small>{form.description.length}/1000 (minimum 40)</small>
            </span>
            <textarea
              maxLength={1000}
              minLength={40}
              name="description"
              onChange={updateField}
              placeholder="Brief summary of AI functionality..."
              required
              className={styles.description}
              rows={4}
              value={form.description}
            />
          </label>

          <label className={styles.field}>
            <span>API Endpoint URL <b>*</b></span>
            <input
              autoComplete="url"
              maxLength={2048}
              name="apiEndpoint"
              onChange={updateField}
              placeholder="https://api.example.com/v1/evaluate"
              required
              type="url"
              value={form.apiEndpoint}
            />
          </label>

          <div className={`${styles.field} ${styles.metricField}`}>
            <div className={styles.labelRow}>
              <span>Evaluation Metrics (15 Available) <b>*</b></span>
              <small>{form.metrics.length} selected</small>
            </div>
            <button
              aria-expanded={metricsOpen}
              className={styles.metricPicker}
              onClick={() => setMetricsOpen((open) => !open)}
              type="button"
            >
              <span>{form.metrics.length ? form.metrics.join(", ") : "Select Evaluation Metrics..."}</span>
              <svg
                aria-hidden="true"
                className={styles.dropdownIcon}
                fill="none"
                height="16"
                viewBox="0 0 24 24"
                width="16"
              >
                <path
                  d="m6 9 6 6 6-6"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.8"
                />
              </svg>
            </button>
            {metricsOpen && (
              <div className={styles.metricOptions} role="group" aria-label="Evaluation metrics">
                {evaluationMetrics.map((metric) => (
                  <label key={metric} className={styles.metricOption}>
                    <input
                      checked={form.metrics.includes(metric)}
                      onChange={() => toggleMetric(metric)}
                      type="checkbox"
                    />
                    <span>{metric}</span>
                  </label>
                ))}
              </div>
            )}
            {form.metrics.length === 0 && (
              <span className={styles.fieldHint}>Select at least one metric.</span>
            )}
          </div>

          <label className={`${styles.field} ${styles.spanTwo}`}>
            <span>Request Payload <b>*</b></span>
            <textarea
              className={styles.payload}
              name="requestPayload"
              onChange={updateField}
              placeholder={'{\n  "prompt": "Explain home loan interest rates",\n  "ai_response": "..."\n}'}
              required
              rows={4}
              value={form.requestPayload}
            />
          </label>

          <div className={styles.formFooter}>
            <p className={styles.feedback} data-status={feedbackStatus} aria-live="polite">{feedback}</p>
            <button className={styles.submitButton} type="submit">Submit</button>
          </div>
        </form>
      </section>}

      <section className={styles.listCard} aria-labelledby="applications-list-title">
        <div className={`${styles.listHeader}${isAdmin ? ` ${styles.adminListHeader}` : ""}`}>
          <h3 id="applications-list-title" className={styles.cardTitle}>Applications List</h3>
          {isAdmin ? (
            <div className={styles.adminFilters}>
              <label className={styles.adminSearch}>
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
                  <circle cx="8.7" cy="8.7" r="5.7" />
                  <path d="m13 13 4 4" />
                </svg>
                <input aria-label="Search applications" onChange={(event) => { setAdminSearch(event.target.value); setCurrentPage(1); }} placeholder="Search applications..." value={adminSearch} />
              </label>
              <label className={styles.statusFilter}>
                <span>Status:</span>
                <select onChange={(event) => { setStatusFilter(event.target.value); setCurrentPage(1); }} value={statusFilter}>
                  <option>All</option>
                  <option>Approved</option>
                  <option>Pending</option>
                  <option>Declined</option>
                  <option>Rejected</option>
                </select>
              </label>
            </div>
          ) : <span>{applications.length} registered</span>}
        </div>
        {filteredApplications.length === 0 ? (
          <p className={styles.emptyState}>{isAdmin ? "No applications match these filters." : "Registered applications will appear here after submission."}</p>
        ) : (
          <div className={styles.tableScroller}>
            <table className={`${styles.table}${isAdmin ? ` ${styles.adminTable}` : ""}`}>
              <thead>
                <tr>
                  <th scope="col">Actions</th>
                  <th scope="col">Status</th>
                  <th scope="col">Name</th>
                  {isAdmin && <th scope="col">Registered By</th>}
                  <th scope="col">Description</th>
                  <th scope="col">Validator</th>
                  <th scope="col">Responsible AI Officer</th>
                  <th scope="col">Product Owner</th>
                  <th scope="col">Evaluation Metrics</th>
                  <th scope="col">API Endpoint</th>
                  <th scope="col">Request Payload</th>
                  {isAdmin && <th scope="col">Comment</th>}
                </tr>
              </thead>
              <tbody>
                {visibleApplications.map((application) => {
                  const status = application.status || "Pending";
                  const statusClass = status === "Approved"
                    ? styles.approvedStatus
                    : status === "Declined" || status === "Rejected"
                      ? styles.declinedStatus
                      : styles.pendingStatus;
                  return (
                  <tr key={`${application.ownerUsername || "self"}:${application.id}`}>
                    <td>
                      <div className={styles.rowActions}>
                        <button
                          aria-label={`Edit ${application.name}`}
                          className={styles.editButton}
                          onClick={() => openEditDialog(application)}
                          title={`Edit ${application.name}`}
                          type="button"
                        >
                          <svg aria-hidden="true" fill="none" height="18" viewBox="0 0 24 24" width="18">
                            <path
                              d="m14 5 5 5M4 20l4.2-.9L19 8.3a2.1 2.1 0 0 0-3-3L5.2 16.1 4 20Z"
                              stroke="currentColor"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="1.8"
                            />
                          </svg>
                        </button>
                        <button
                          aria-label={`Delete ${application.name}`}
                          className={styles.deleteButton}
                          onClick={() => setApplicationToDelete(application)}
                          title={`Delete ${application.name}`}
                          type="button"
                        >
                          <svg aria-hidden="true" fill="none" height="18" viewBox="0 0 24 24" width="18">
                            <path
                              d="M4 7h16M10 11v6m4-6v6M5.5 7l1 13h11l1-13M9 7V4h6v3"
                              stroke="currentColor"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="1.8"
                            />
                          </svg>
                        </button>
                      </div>
                    </td>
                    <td><span className={`${styles.applicationStatus} ${statusClass}`}>{status}</span></td>
                    <td className={styles.strongCell}>{application.name}</td>
                    {isAdmin && <td>{application.registeredBy || application.ownerUsername}</td>}
                    <td>{application.description}</td>
                    <td>{application.validator || "—"}</td>
                    <td>{application.aiOfficer}</td>
                    <td>{application.productOwner}</td>
                    <td>{application.metrics.join(", ")}</td>
                    <td className={styles.endpointCell}>{application.apiEndpoint}</td>
                    <td><pre className={styles.payloadPreview}>{application.requestPayload}</pre></td>
                    {isAdmin && <td className={styles.commentCell}>{application.comment || "NA"}</td>}
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {pageCount > 1 && (
          <nav className={styles.pagination} aria-label="Applications list pages">
            <span className={styles.pageSummary}>
              Showing {(visiblePage - 1) * APPLICATIONS_PER_PAGE + 1}–
              {Math.min(visiblePage * APPLICATIONS_PER_PAGE, filteredApplications.length)} of {filteredApplications.length}
            </span>
            <div className={styles.pageControls}>
              <button
                className={styles.pageButton}
                disabled={visiblePage === 1}
                onClick={() => setCurrentPage(visiblePage - 1)}
                type="button"
              >
                Previous
              </button>
              <span className={styles.pageNumber} aria-current="page">
                Page {visiblePage} of {pageCount}
              </span>
              <button
                className={styles.pageButton}
                disabled={visiblePage === pageCount}
                onClick={() => setCurrentPage(visiblePage + 1)}
                type="button"
              >
                Next
              </button>
            </div>
          </nav>
        )}
      </section>
      {editingApplicationId && (
        <div className={styles.modalBackdrop}>
          <section
            aria-labelledby="edit-application-title"
            aria-modal="true"
            className={styles.editDialog}
            role="dialog"
          >
            <header className={styles.dialogHeader}>
              <div>
                <h3 id="edit-application-title" className={styles.cardTitle}>
                  {applications.find((application) => application.id === editingApplicationId)?.name || "Application"}
                </h3>
                <p>Update the application details and save your changes.</p>
              </div>
              <button
                aria-label="Close edit application dialog"
                className={styles.closeDialogButton}
                onClick={closeEditDialog}
                type="button"
              >
                ×
              </button>
            </header>
            <form className={styles.form} onSubmit={handleEditSubmit}>
              <label className={styles.field}>
                <span>Application Name <b>*</b></span>
                <input maxLength={100} name="name" onChange={(event) => setEditForm((current) => ({ ...current, name: event.target.value }))} required value={editForm.name} />
              </label>
              <label className={styles.field}>
                <span>Responsible AI Officer <b>*</b></span>
                <select name="aiOfficer" onChange={(event) => setEditForm((current) => ({ ...current, aiOfficer: event.target.value }))} required value={editForm.aiOfficer}>
                  <option value="">Select Officer</option>
                  {officers.map((officer) => <option key={officer} value={officer}>{officer}</option>)}
                </select>
              </label>
              <label className={styles.field}>
                <span>Product Owner <b>*</b></span>
                <select name="productOwner" onChange={(event) => setEditForm((current) => ({ ...current, productOwner: event.target.value }))} required value={editForm.productOwner}>
                  <option value="">Select Owner</option>
                  {productOwners.map((owner) => <option key={owner} value={owner}>{owner}</option>)}
                </select>
              </label>
              <label className={styles.field}>
                <span>Validator <b>*</b></span>
                <select name="validator" onChange={(event) => setEditForm((current) => ({ ...current, validator: event.target.value }))} required value={editForm.validator}>
                  <option value="">Select Validator</option>
                  {validators.map((validator) => <option key={validator} value={validator}>{validator}</option>)}
                </select>
              </label>
              {isAdmin && (
                <>
                  <label className={styles.field}>
                    <span>Application Status <b>*</b></span>
                    <select name="status" onChange={(event) => setEditForm((current) => ({ ...current, status: event.target.value }))} required value={editForm.status}>
                      <option>Approved</option>
                      <option>Pending</option>
                      <option>Declined</option>
                      <option>Rejected</option>
                    </select>
                  </label>
                  <label className={`${styles.field} ${styles.spanTwo}`}>
                    <span>Review Comment</span>
                    <textarea
                      className={styles.adminReviewComment}
                      maxLength={500}
                      name="comment"
                      onChange={(event) => setEditForm((current) => ({ ...current, comment: event.target.value }))}
                      placeholder="Add a comment for this status change..."
                      rows={3}
                      value={editForm.comment}
                    />
                  </label>
                </>
              )}
              <label className={`${styles.field} ${styles.spanTwo}`}>
                <span className={styles.labelRow}>
                  <span>App Description <b>*</b></span>
                  <small>{editForm.description.length}/1000 (minimum 40)</small>
                </span>
                <textarea className={styles.description} maxLength={1000} minLength={40} name="description" onChange={(event) => setEditForm((current) => ({ ...current, description: event.target.value }))} required rows={4} value={editForm.description} />
              </label>
              <label className={styles.field}>
                <span>API Endpoint URL <b>*</b></span>
                <input maxLength={2048} name="apiEndpoint" onChange={(event) => setEditForm((current) => ({ ...current, apiEndpoint: event.target.value }))} required type="url" value={editForm.apiEndpoint} />
              </label>
              <div className={`${styles.field} ${styles.metricField}`}>
                <div className={styles.labelRow}>
                  <span>Evaluation Metrics (15 Available) <b>*</b></span>
                  <small>{editForm.metrics.length} selected</small>
                </div>
                <button aria-expanded={editMetricsOpen} className={styles.metricPicker} onClick={() => setEditMetricsOpen((open) => !open)} type="button">
                  <span>{editForm.metrics.length ? editForm.metrics.join(", ") : "Select Evaluation Metrics..."}</span>
                  <svg aria-hidden="true" className={styles.dropdownIcon} fill="none" height="16" viewBox="0 0 24 24" width="16">
                    <path d="m6 9 6 6 6-6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
                  </svg>
                </button>
                {editMetricsOpen && (
                  <div className={styles.metricOptions} role="group" aria-label="Evaluation metrics">
                    {evaluationMetrics.map((metric) => (
                      <label key={metric} className={styles.metricOption}>
                        <input checked={editForm.metrics.includes(metric)} onChange={() => toggleEditMetric(metric)} type="checkbox" />
                        <span>{metric}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
              <label className={`${styles.field} ${styles.spanTwo}`}>
                <span>Request Payload <b>*</b></span>
                <textarea className={styles.payload} name="requestPayload" onChange={(event) => setEditForm((current) => ({ ...current, requestPayload: event.target.value }))} required rows={4} value={editForm.requestPayload} />
              </label>
              <div className={styles.formFooter}>
                <p className={styles.feedback} data-status={editFeedback && editFeedback.includes("successfully") ? "success" : editFeedback ? "error" : ""} aria-live="polite">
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
      {applicationToDelete && (
        <ConfirmDialog
          cancelLabel="No"
          centered
          confirmLabel="Yes"
          description={applicationToDelete.name}
          emphasizeDescription
          onCancel={() => setApplicationToDelete(null)}
          onConfirm={handleConfirmDeleteApplication}
          title="Are you sure you want to delete?"
        />
      )}
    </div>
  );
}
