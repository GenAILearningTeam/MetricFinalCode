import React, { useMemo, useState } from "react";
import NavigationIcon from "../components/NavigationIcon.jsx";
import styles from "./RequestListPage.module.css";

const statuses = ["Pending", "Approved", "Declined", "Rejected", "All"];

export default function RequestListPage({ applications, headingRef, onUpdateRequestStatus }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("Pending");
  const [expandedId, setExpandedId] = useState(() =>
    applications.find((application) => (application.status || "Pending") === "Pending")?.id || null,
  );
  const [decliningId, setDecliningId] = useState(null);
  const [decisionStatus, setDecisionStatus] = useState("Declined");
  const [declineReason, setDeclineReason] = useState("");
  const [feedback, setFeedback] = useState("");
  const [feedbackStatus, setFeedbackStatus] = useState("");

  const visibleApplications = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return applications.filter((application) => {
      const status = application.status || "Pending";
      const matchesStatus = statusFilter === "All" || status === statusFilter;
      const searchable = [
        application.name,
        application.registeredBy,
        application.productOwner,
        application.aiOfficer,
        application.validator,
        application.description,
      ].join(" ").toLocaleLowerCase();
      return matchesStatus && (!normalizedQuery || searchable.includes(normalizedQuery));
    });
  }, [applications, query, statusFilter]);

  function decide(application, status, comment = "") {
    const result = onUpdateRequestStatus(application, status, comment);
    setFeedback(result.message);
    setFeedbackStatus(result.status);
    if (result.status === "success") {
      setDecliningId(null);
      setDeclineReason("");
    }
  }

  function submitDecision(application) {
    if (decisionStatus === "Declined" && !declineReason.trim()) {
      setFeedback("Enter a reason before referring this request.");
      setFeedbackStatus("error");
      return;
    }
    decide(application, decisionStatus, declineReason);
  }

  return (
    <section aria-label="Application approval requests" className={styles.page}>
      <header className={styles.header}>
        <div>
          <h2 ref={headingRef} tabIndex={-1}>Approval Requests</h2>
          <p>Review application registrations and their requested evaluation metrics.</p>
        </div>
        <div className={styles.controls}>
          <label className={styles.search}>
            <NavigationIcon name="search" />
            <span className={styles.visuallyHidden}>Search requests</span>
            <input
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search applications..."
              type="search"
              value={query}
            />
          </label>
          <label className={styles.statusFilter}>
            <span>Status</span>
            <select onChange={(event) => setStatusFilter(event.target.value)} value={statusFilter}>
              {statuses.map((status) => <option key={status} value={status}>{status === "Pending" ? "Pending Approval" : status}</option>)}
            </select>
          </label>
        </div>
      </header>

      {feedback && <p aria-live="polite" className={`${styles.feedback} ${styles[feedbackStatus]}`}>{feedback}</p>}

      <div className={styles.list}>
        {visibleApplications.map((application) => {
          const status = application.status || "Pending";
          const isExpanded = expandedId === application.id;
          const isDeclining = decliningId === application.id;
          return (
            <article className={styles.request} key={`${application.ownerUsername}:${application.id}`}>
              <button
                aria-expanded={isExpanded}
                className={styles.requestHeader}
                onClick={() => setExpandedId(isExpanded ? null : application.id)}
                type="button"
              >
                <span className={styles.requestSummary}>
                  <strong>{application.name}</strong>
                  <span className={styles.requestMeta}>
                    <span className={styles.version}>Validator: {application.validator || "—"}</span>
                    <span>Product Owner: {application.productOwner}</span>
                    <span>Developer: {application.registeredBy}</span>
                  </span>
                </span>
                <span className={`${styles.status} ${styles[`status${status}`]}`}>{status === "Pending" ? "Pending Approval" : status}</span>
                <span aria-hidden="true" className={`${styles.chevron}${isExpanded ? ` ${styles.expanded}` : ""}`} />
              </button>

              {isExpanded && (
                <div className={styles.details}>
                  <div className={styles.applicationInfo}>
                    <div>
                      <h3>Application Description</h3>
                      <p>{application.description || "No description provided."}</p>
                    </div>
                    <div>
                      <h3>Application URL</h3>
                      <a href={application.apiEndpoint} rel="noreferrer" target="_blank">{application.apiEndpoint}</a>
                    </div>
                    <div>
                      <h3>Evaluation Metrics ({application.metrics.length})</h3>
                      <div className={styles.metrics}>
                        {application.metrics.map((metric) => <span key={metric}>{metric}</span>)}
                      </div>
                    </div>
                  </div>
                  <div className={styles.payloadSection}>
                    <h3>Request Payload Preview</h3>
                    <pre>{application.requestPayload}</pre>
                  </div>

                  {(status === "Declined" || status === "Rejected") && application.comment && (
                    <p className={styles.declineComment}><strong>{status === "Rejected" ? "Rejection reason:" : "Referral reason:"}</strong> {application.comment}</p>
                  )}

                  {status === "Pending" && (
                    <div className={styles.actions}>
                      {isDeclining ? (
                        <div className={styles.declineForm}>
                          <label htmlFor={`decline-reason-${application.id}`}>Reason for {decisionStatus === "Rejected" ? "rejection" : "referral"}</label>
                          <textarea
                            autoFocus
                            id={`decline-reason-${application.id}`}
                            onChange={(event) => setDeclineReason(event.target.value)}
                            placeholder="Add a reason that will be sent to the developer..."
                            rows={3}
                            value={declineReason}
                          />
                          <div className={styles.declineActions}>
                            <button onClick={() => { setDecliningId(null); setDeclineReason(""); }} type="button">Cancel</button>
                            <button className={`${styles.declineButton}${decisionStatus === "Declined" ? ` ${styles.referButton}` : ""}`} onClick={() => submitDecision(application)} type="button">
                              {decisionStatus === "Rejected" ? "Reject" : "Refer"}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <p>Action required from product owner to onboard application.</p>
                          <div className={styles.decisionButtons}>
                            <button className={styles.approveButton} onClick={() => decide(application, "Approved")} type="button">
                              <span aria-hidden="true">&#10003;</span> Approve Registration
                            </button>
                            <button className={`${styles.declineButton} ${styles.referButton}`} onClick={() => { setDecliningId(application.id); setDecisionStatus("Declined"); setFeedback(""); }} type="button">
                              <span aria-hidden="true">&#215;</span> Refer
                            </button>
                            <button className={styles.declineButton} onClick={() => decide(application, "Rejected")} type="button">
                              <span aria-hidden="true">&#215;</span> Reject
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}
            </article>
          );
        })}
        {visibleApplications.length === 0 && (
          <p className={styles.emptyState}>
            {query.trim() ? "No requests match your search." : `No ${statusFilter === "All" ? "" : `${statusFilter.toLocaleLowerCase()} `}requests to show.`}
          </p>
        )}
      </div>
    </section>
  );
}