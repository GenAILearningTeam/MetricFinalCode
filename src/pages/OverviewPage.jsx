import React, { useEffect, useMemo, useRef, useState } from "react";
import { applications, dateRanges } from "../config/demoUsers.js";
import ConfigureFavoritesModal from "../components/ConfigureFavoritesModal.jsx";
import MetricCard from "../components/MetricCard.jsx";
import NavigationIcon from "../components/NavigationIcon.jsx";

export default function OverviewPage({
  application,
  dateRange,
  favoriteApp,
  favoritesError,
  favoritesLoading,
  feedback,
  metrics,
  onApplicationChange,
  onDateRangeChange,
  onMetricDetails,
  onExport,
  onSaveFavoriteMetrics,
}) {
  const [isFavoritesModalOpen, setIsFavoritesModalOpen] = useState(false);
  const [modalFeedback, setModalFeedback] = useState("");
  const favoriteButtonRef = useRef(null);

  const selectedMetricsCount = useMemo(() => {
    if (!favoriteApp?.categories) return 0;
    return favoriteApp.categories.reduce(
      (total, category) =>
        total + category.metrics.filter((metric) => metric.isFavorite).length,
      0,
    );
  }, [favoriteApp]);

  useEffect(() => {
    setModalFeedback("");
  }, [application]);

  function handleCloseModal() {
    setIsFavoritesModalOpen(false);
    window.setTimeout(() => favoriteButtonRef.current?.focus(), 0);
  }

  async function handleSaveFavorites(applicationId, favoriteMetricIds) {
    await onSaveFavoriteMetrics(applicationId, favoriteMetricIds);
    setModalFeedback(
      `Updated ${favoriteMetricIds.length} favourite ${favoriteMetricIds.length === 1 ? "metric" : "metrics"} for ${application}.`,
    );
  }

  return (
    <section className="overview-dashboard" aria-label="Application overview">
      <div className="overview-heading">
        <h3>{application}</h3>
        <div className="overview-actions">
          <button
            aria-expanded={isFavoritesModalOpen}
            aria-haspopup="dialog"
            className={`overview-action favorite-action${selectedMetricsCount > 0 ? " is-favorite" : ""}`}
            onClick={() => setIsFavoritesModalOpen(true)}
            ref={favoriteButtonRef}
            type="button"
          >
            <NavigationIcon name="favourites" />
            Favourite
            {!favoritesLoading && favoriteApp && (
              <span className="favorite-count-pill">{selectedMetricsCount}</span>
            )}
          </button>
          <button className="overview-action export-action" onClick={onExport} type="button">
            Export Report
          </button>
        </div>
      </div>
      <div className="overview-filters">
        <label className="overview-filter">
          <span>App</span>
          <select onChange={(event) => onApplicationChange(event.target.value)} value={application}>
            {applications.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>
        <label className="overview-filter range-filter">
          <span>Range</span>
          <select onChange={(event) => onDateRangeChange(event.target.value)} value={dateRange}>
            {dateRanges.map((range) => <option key={range} value={range}>{range}</option>)}
          </select>
        </label>
      </div>
      <p aria-live="polite" className="overview-feedback">{modalFeedback || feedback}</p>
      <section className="overall-score-card" aria-label="Overall evaluation summary">
        <div className="overall-score">
          <div
            aria-label={`Overall evaluation score ${metrics.overallScore}%`}
            className="score-ring"
            role="img"
            style={{ "--score": `${metrics.overallScore}%` }}
          >
            <span>{metrics.overallScore}%</span>
          </div>
          <strong>Overall Evaluation Score</strong>
        </div>
        <div className="case-summary">
          <div><span>Total Cases</span><strong>{metrics.totalCases.toLocaleString()}</strong></div>
          <div><span>Evaluated Cases</span><strong>{metrics.evaluatedCases.toLocaleString()}</strong></div>
          <div><span>Flagged Cases</span><strong className="flagged-value">{metrics.flaggedCases.toLocaleString()}</strong></div>
        </div>
      </section>

      <div className="metric-grid">
        <MetricCard
          title="Safety Metrics"
          labelledBy="safety-metrics-heading"
          onDetails={() => onMetricDetails("Safety Metrics")}
        >
          <div className="safety-metrics">
            {metrics.safetyMetrics.map(({ label, value }) => (
              <div className="safety-metric" key={label}>
                <span>{label}</span>
                <strong className={value === "0.00%" ? "safety-alert" : ""}>{value}</strong>
              </div>
            ))}
          </div>
        </MetricCard>

        <MetricCard
          title="Quality Metrics"
          labelledBy="quality-metrics-heading"
          onDetails={() => onMetricDetails("Quality Metrics")}
        >
          <div className="quality-metrics">
            {metrics.qualityMetrics.map(({ label, value, color }) => (
              <div className="quality-metric" key={label}>
                <div className="quality-metric-label">
                  <span>{label}</span><strong>{value.toFixed(1)}%</strong>
                </div>
                <div className="quality-track">
                  <span className={`quality-fill ${color}`} style={{ width: `${value}%` }} />
                </div>
              </div>
            ))}
          </div>
        </MetricCard>

        <MetricCard
          title="Standard NLP Metrics"
          labelledBy="nlp-metrics-heading"
          onDetails={() => onMetricDetails("Standard NLP Metrics")}
        >
          <div className="compact-metrics">
            {metrics.nlpMetrics.map(({ label, value }) => (
              <div className="compact-metric" key={label}>
                <span>{label}</span><strong>{value}</strong>
              </div>
            ))}
          </div>
        </MetricCard>

        <MetricCard
          title="Business Metrics"
          labelledBy="business-metrics-heading"
          onDetails={() => onMetricDetails("Business Metrics")}
        >
          <div className="business-metrics">
            {metrics.businessMetrics.map(({ label, value }) => (
              <div className="business-metric" key={label}>
                <span>{label}</span><strong>{value.toFixed(1)}%</strong>
              </div>
            ))}
          </div>
        </MetricCard>
      </div>

      {isFavoritesModalOpen && (
        <ConfigureFavoritesModal
          application={favoriteApp}
          isLoading={favoritesLoading}
          loadError={favoritesError}
          onClose={handleCloseModal}
          onSave={handleSaveFavorites}
        />
      )}
    </section>
  );
}
