import React, { useMemo, useState } from "react";
import styles from "./AdminOverviewPage.module.css";

const sortOptions = [
  { value: "default", label: "Sort: Default" },
  { value: "score-desc", label: "Highest score" },
  { value: "score-asc", label: "Lowest score" },
  { value: "name", label: "Application name" },
];

function getApplicationStatus(application) {
  if (application.status === "Pending") return { label: "Pending approval", tone: "pending" };
  if (application.status === "Declined") return { label: "Declined", tone: "failed" };
  if (application.status === "Rejected") return { label: "Rejected", tone: "failed" };
  if (typeof application.score !== "number") return { label: "No evaluation yet", tone: "unknown" };
  if (application.score >= 95) return { label: "Passed · Healthy", tone: "healthy" };
  if (application.score >= 90) return { label: "Passed · Low risk", tone: "passed" };
  if (application.score >= 80) return { label: "Passed · Medium warning", tone: "warning" };
  if (application.score >= 70) return { label: "Failed · High severity", tone: "high" };
  return { label: "Failed · Critical", tone: "failed" };
}

export default function AdminOverviewPage({ applications, search = "", onRunEvaluation }) {
  const [query, setQuery] = useState(search);
  const [sortBy, setSortBy] = useState("default");
  const scores = applications.map(({ score }) => score).filter((score) => typeof score === "number");
  const passedCount = scores.filter((score) => score >= 90).length;
  const failedCount = scores.filter((score) => score < 80).length;
  const averageScore = scores.length
    ? scores.reduce((total, score) => total + score, 0) / scores.length
    : null;

  const visibleApplications = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    const filtered = applications.filter((application) => [
      application.name,
      application.registeredBy,
      application.productOwner,
      getApplicationStatus(application).label,
    ].some((value) => String(value || "").toLocaleLowerCase().includes(normalizedQuery)));
    if (sortBy === "score-desc") return [...filtered].sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
    if (sortBy === "score-asc") return [...filtered].sort((a, b) => (a.score ?? Infinity) - (b.score ?? Infinity));
    if (sortBy === "name") return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
    return filtered;
  }, [applications, query, sortBy]);

  return (
    <section aria-label="Admin dashboard overview" className={styles.page}>
      <header className={styles.header}>
        <h2>Dashboard</h2>
        <div className={styles.controls}>
          <label className={styles.search}>
            <span className={styles.visuallyHidden}>Search applications</span>
            <input onChange={(event) => setQuery(event.target.value)} placeholder="Search app or severity..." type="search" value={query} />
          </label>
          <label className={styles.sort}>
            <span className={styles.visuallyHidden}>Sort applications</span>
            <select onChange={(event) => setSortBy(event.target.value)} value={sortBy}>
              {sortOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>
        </div>
      </header>

      <section aria-label="Application evaluation summary" className={styles.summary}>
        <div className={styles.summaryItem}><span>Total Monitored Apps</span><strong>{applications.length}</strong></div>
        <div className={styles.summaryItem}><span>Passed Apps</span><strong className={styles.passedValue}>{passedCount}</strong></div>
        <div className={styles.summaryItem}><span>Failed Apps</span><strong className={styles.failedValue}>{failedCount}</strong></div>
        <div className={styles.summaryItem}><span>Average App Pass Rate</span><strong className={styles.averageValue}>{averageScore === null ? "—" : `${averageScore.toFixed(1)}%`}</strong></div>
      </section>

      <div className={styles.applicationGrid}>
        {visibleApplications.map((application) => {
          const status = getApplicationStatus(application);
          return (
            <article className={styles.applicationCard} key={application.id}>
              <span className={`${styles.status} ${styles[`status${status.tone}`]}`}>
                <i aria-hidden="true" />{status.label}
              </span>
              <div className={styles.applicationHeading}>
                <h3>{application.name}</h3>
                <span>{application.version || ""}</span>
              </div>
              <div className={styles.scoreRow}>
                <strong className={typeof application.score === "number" && application.score < 80 ? styles.scoreFailed : ""}>
                  {typeof application.score === "number" ? `${application.score.toFixed(1)}%` : "No score yet"}
                </strong>
                <button onClick={() => onRunEvaluation(application)} type="button">Run Eval</button>
              </div>
              <div aria-label={typeof application.score === "number" ? `Pass rate ${application.score}%` : "No evaluation score"} className={styles.scoreTrack} role="img">
                <span className={styles[`bar${status.tone}`]} style={{ width: `${application.score ?? 0}%` }} />
              </div>
              <div className={styles.cardMeta}>
                <span>Owner: {application.registeredBy || "Platform"}</span>
                {application.productOwner && <span>Product Owner: {application.productOwner}</span>}
              </div>
            </article>
          );
        })}
        {visibleApplications.length === 0 && (
          <p className={styles.emptyState}>{query.trim() ? "No applications match your search." : "No applications are available."}</p>
        )}
      </div>
    </section>
  );
}