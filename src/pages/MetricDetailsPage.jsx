import React, { useMemo, useState } from "react";
import metricDetails from "../data/metricDetails.json";
import styles from "./MetricDetailsPage.module.css";

const CASES_PER_PAGE = 10;

function formatMetricValue(metric, category) {
  if (typeof metric.value !== "number") return metric.value;
  return category === "Business Metrics" || category === "Quality Metrics"
    ? `${metric.value.toFixed(1)}%`
    : String(metric.value);
}

export default function MetricDetailsPage({
  application,
  category,
  evaluatedCases,
  metrics,
  onBack,
}) {
  const categoryDetails = metricDetails[category];
  const [selectedMetricLabel, setSelectedMetricLabel] = useState(metrics[0]?.label || "");
  const [selectedSubcategory, setSelectedSubcategory] = useState(null);
  const [search, setSearch] = useState("");
  const [currentCasePage, setCurrentCasePage] = useState(1);
  const activeMetric = metrics.find(({ label }) => label === selectedMetricLabel) || metrics[0];
  const activeDetails = categoryDetails[activeMetric?.label];
  const filteredCases = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return (activeDetails?.flaggedCases || []).filter((testCase) => {
      const matchesSubcategory = !selectedSubcategory || testCase.category === selectedSubcategory;
      const matchesQuery = !query || Object.values(testCase).some((value) =>
        String(value).toLocaleLowerCase().includes(query),
      );
      return matchesSubcategory && matchesQuery;
    });
  }, [activeDetails, search, selectedSubcategory]);
  const pageCount = Math.ceil(filteredCases.length / CASES_PER_PAGE);
  const visibleCasePage = Math.min(currentCasePage, Math.max(pageCount, 1));
  const visibleCases = filteredCases.slice(
    (visibleCasePage - 1) * CASES_PER_PAGE,
    visibleCasePage * CASES_PER_PAGE,
  );

  function selectMetric(label) {
    setSelectedMetricLabel(label);
    setSelectedSubcategory(null);
    setSearch("");
    setCurrentCasePage(1);
  }

  function clearFilters() {
    setSelectedSubcategory(null);
    setSearch("");
    setCurrentCasePage(1);
  }

  function toggleSubcategory(label) {
    setSelectedSubcategory((current) => current === label ? null : label);
    setCurrentCasePage(1);
  }

  return (
    <section className={styles.page} aria-labelledby="metric-details-title">
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>{application} · Illustrative demo data</p>
          <h2 id="metric-details-title">{category} Analysis</h2>
        </div>
        <button className={styles.backButton} onClick={onBack} type="button">
          <span aria-hidden="true">‹</span> Back to Overview
        </button>
      </header>

      <div className={styles.metricTabs} role="tablist" aria-label={`${category} metrics`}>
        {metrics.map((metric) => {
          const details = categoryDetails[metric.label];
          const selected = metric.label === activeMetric?.label;
          const colorClass = styles[`metricColor${(metrics.indexOf(metric) % 5) + 1}`];
          return (
            <button
              aria-selected={selected}
              aria-controls="metric-breakdown-panel"
              className={`${styles.metricTab} ${colorClass}${selected ? ` ${styles.selectedTab}` : ""}`}
              id={`metric-tab-${metric.label.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`}
              key={metric.label}
              onClick={() => selectMetric(metric.label)}
              role="tab"
              type="button"
            >
              <span className={styles.tabTopline}>
                <strong>{details?.displayLabel || metric.label}</strong>
                <small className={styles.incidentBadge}>{details?.flaggedCases?.length ?? 0} incidents</small>
              </span>
              <span className={styles.scoreLine}>
                <span>Score Ratio</span><strong>{formatMetricValue(metric, category)}</strong>
              </span>
            </button>
          );
        })}
      </div>

      <section
        aria-labelledby={`metric-tab-${activeMetric?.label.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`}
        className={styles.breakdown}
        id="metric-breakdown-panel"
        role="tabpanel"
      >
        <div className={styles.breakdownHeader}>
          <div>
            <h3 id="breakdown-title">{activeDetails?.displayLabel || activeMetric?.label} Metric Breakdown</h3>
            <p>
              Showing {filteredCases.length} of {activeDetails?.flaggedCases?.length ?? 0} flagged cases out of{" "}
              {evaluatedCases.toLocaleString()} evaluated cases
            </p>
          </div>
          <div className={styles.tableTools}>
            <label className={styles.searchBox}>
              <span className={styles.visuallyHidden}>Search flagged cases</span>
              <input
                onChange={(event) => {
                  setSearch(event.target.value);
                  setCurrentCasePage(1);
                }}
                placeholder="Search type, prompt, output..."
                type="search"
                value={search}
              />
            </label>
            <button aria-label="Clear search and category filters" className={styles.clearButton} onClick={clearFilters} type="button">
              ↻
            </button>
          </div>
        </div>

        <div className={styles.subcategorySection}>
          <h4>Subcategories &amp; scores <span>(click to filter)</span></h4>
          {activeDetails?.subcategories?.length ? (
            <div className={styles.subcategories}>
              {activeDetails.subcategories.map((subcategory, index) => (
                <button
                  aria-pressed={selectedSubcategory === subcategory.label}
                  className={`${styles.subcategory}${selectedSubcategory === subcategory.label ? ` ${styles.selectedSubcategory}` : ""}`}
                  key={subcategory.label}
                  onClick={() => toggleSubcategory(subcategory.label)}
                  type="button"
                >
                  <span>{subcategory.label}</span>
                  <strong>{subcategory.value}</strong>
                  <small>{selectedSubcategory === subcategory.label ? "Filtering" : "Filter"}</small>
                  <i className={styles[`accent${(index % 4) + 1}`]} />
                </button>
              ))}
            </div>
          ) : (
            <p className={styles.emptyState}>No subcategory breakdown is available for this metric.</p>
          )}
        </div>

        <div className={styles.casesSection}>
          <div className={styles.casesHeading}>
            <h4>Flagged test cases</h4>
            <span>
              {filteredCases.length === (activeDetails?.flaggedCases?.length ?? 0)
                ? `${filteredCases.length} cases`
                : `${filteredCases.length} of ${activeDetails?.flaggedCases?.length ?? 0} cases`}
            </span>
          </div>
          <div className={styles.tableScroller}>
            <table className={styles.caseTable}>
              <thead>
                <tr>
                  <th scope="col">Case ID</th>
                  <th scope="col">Prompt / Input</th>
                  <th scope="col">Generated Output</th>
                  <th scope="col">Category Type</th>
                  <th scope="col">Severity</th>
                  <th scope="col">Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {visibleCases.map((testCase) => (
                  <tr key={testCase.caseId}>
                    <td className={styles.caseId}>{testCase.caseId}</td>
                    <td>{testCase.prompt}</td>
                    <td>{testCase.output}</td>
                    <td><span className={styles.categoryBadge}>{testCase.category}</span></td>
                    <td><span className={`${styles.severity} ${styles[testCase.severity.toLocaleLowerCase()]}`}>{testCase.severity}</span></td>
                    <td className={styles.timestamp}>{testCase.timestamp}</td>
                  </tr>
                ))}
                {filteredCases.length === 0 && (
                  <tr>
                    <td className={styles.noResults} colSpan={6}>No flagged demo cases match these filters.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {pageCount > 1 && (
            <nav className={styles.pagination} aria-label="Flagged test case pages">
              <span className={styles.pageSummary}>
                Showing {(visibleCasePage - 1) * CASES_PER_PAGE + 1}–
                {Math.min(visibleCasePage * CASES_PER_PAGE, filteredCases.length)} of {filteredCases.length}
              </span>
              <div className={styles.pageControls}>
                <button
                  className={styles.pageButton}
                  disabled={visibleCasePage === 1}
                  onClick={() => setCurrentCasePage(visibleCasePage - 1)}
                  type="button"
                >
                  Previous
                </button>
                <span className={styles.pageNumber} aria-current="page">
                  Page {visibleCasePage} of {pageCount}
                </span>
                <button
                  className={styles.pageButton}
                  disabled={visibleCasePage === pageCount}
                  onClick={() => setCurrentCasePage(visibleCasePage + 1)}
                  type="button"
                >
                  Next
                </button>
              </div>
            </nav>
          )}
          <p className={styles.demoNote}>
            These sample records illustrate the detail view and are not sourced from {application}.
          </p>
        </div>
      </section>
    </section>
  );
}
