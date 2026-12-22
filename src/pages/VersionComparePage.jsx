import React, { useEffect, useMemo, useState } from "react";
import { fetchDatasets } from "../services/datasetService.js";
import styles from "./VersionComparePage.module.css";

const evaluation1Versions = ["v1", "v2", "v3"];
const evaluation2Versions = ["v1", "v2", "v3", "v4"];
const metricGroups = [
  {
    title: "Safety Metrics",
    metrics: new Set(["pii", "toxicity", "bias", "bias score", "injector", "prompt injection"]),
  },
  {
    title: "Quality Metrics",
    metrics: new Set(["hallucination", "refusal", "exact match", "relevance to prompt", "sentiment analysis"]),
  },
  {
    title: "Standard NLP Metrics",
    metrics: new Set(["bleu score", "rouge-l", "meteor", "sari"]),
  },
  {
    title: "Business Metrics",
    metrics: new Set(["qa accuracy", "summarization accuracy"]),
  },
];
const metricGroupClassNames = {
  "Safety Metrics": "safetyGroup",
  "Quality Metrics": "qualityGroup",
  "Standard NLP Metrics": "nlpGroup",
  "Business Metrics": "businessGroup",
  "Other Metrics": "otherGroup",
};

function getMetricGroup(metric) {
  const normalized = metric.trim().toLocaleLowerCase();
  return metricGroups.find((group) => group.metrics.has(normalized))?.title
    || "Other Metrics";
}

function getMetricValues(metric, index, firstVersion, secondVersion) {
  const firstVersionNumber = Number(firstVersion.slice(1));
  const secondVersionNumber = Number(secondVersion.slice(1));
  const decimalMetric = /bleu|rouge|meteor/i.test(metric);
  const percentageMetric = !decimalMetric && !/sari/i.test(metric);
  const base = decimalMetric ? 0.68 + ((index * 7) % 17) / 100 : 68 + ((index * 7) % 19);
  const firstValue = base + (firstVersionNumber - 1) * (decimalMetric ? 0.012 : 1.8);
  const secondValue = base + (secondVersionNumber - 1) * (decimalMetric ? 0.012 : 1.8) - (decimalMetric ? 0.021 : 3.1);
  return {
    first: decimalMetric
      ? firstValue.toFixed(3)
      : percentageMetric
        ? `${firstValue.toFixed(1)}%`
        : firstValue.toFixed(1),
    second: decimalMetric
      ? secondValue.toFixed(3)
      : percentageMetric
        ? `${secondValue.toFixed(1)}%`
        : secondValue.toFixed(1),
    firstWidth: Math.max(8, Math.min(100, decimalMetric ? firstValue * 100 : firstValue)),
    secondWidth: Math.max(8, Math.min(100, decimalMetric ? secondValue : secondValue)),
  };
}

export default function VersionComparePage({ applications = [], initialDataset = null, headingRef }) {
  const [datasets, setDatasets] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [selectedApplicationId, setSelectedApplicationId] = useState(
    initialDataset
      ? applications.find((application) => application.name === initialDataset.application)?.id || ""
      : applications[0]?.id || "",
  );
  const [selectedDatasetId, setSelectedDatasetId] = useState(initialDataset?.id || "");
  const [evaluation1, setEvaluation1] = useState("v2");
  const [evaluation2, setEvaluation2] = useState("v3");
  const [hasCompared, setHasCompared] = useState(true);
  const [comparisonError, setComparisonError] = useState("");

  const selectedApplication = applications.find((application) => application.id === selectedApplicationId);
  const availableDatasets = useMemo(
    () => datasets.filter((dataset) => dataset.application === selectedApplication?.name),
    [datasets, selectedApplication],
  );
  const selectedDataset = availableDatasets.find((dataset) => dataset.id === selectedDatasetId);
  const visibleMetrics = selectedApplication?.metrics || [];
  const groupedMetrics = useMemo(() => {
    const groups = new Map();
    visibleMetrics.forEach((metric) => {
      const title = getMetricGroup(metric);
      if (!groups.has(title)) groups.set(title, []);
      groups.get(title).push(metric);
    });
    return [
      ...metricGroups
        .map(({ title }) => [title, groups.get(title) || []])
        .filter(([, metrics]) => metrics.length > 0),
      ...(groups.has("Other Metrics") ? [["Other Metrics", groups.get("Other Metrics")]] : []),
    ];
  }, [visibleMetrics]);

  useEffect(() => {
    let cancelled = false;
    async function loadDatasets() {
      try {
        const loaded = await fetchDatasets();
        if (!cancelled) {
          setDatasets(loaded);
          setLoadError("");
        }
      } catch {
        if (!cancelled) setLoadError("Unable to load datasets. Please try again.");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    loadDatasets();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (initialDataset && applications.some((application) => application.name === initialDataset.application)) {
      setSelectedApplicationId(
        applications.find((application) => application.name === initialDataset.application).id,
      );
      setSelectedDatasetId(initialDataset.id);
    }
  }, [applications, initialDataset]);

  useEffect(() => {
    if (isLoading) return;
    if (!availableDatasets.some((dataset) => dataset.id === selectedDatasetId)) {
      setSelectedDatasetId(availableDatasets[0]?.id || "");
    }
  }, [availableDatasets, isLoading, selectedDatasetId]);

  function handleApplicationChange(event) {
    const nextApplicationId = event.target.value;
    const nextApplication = applications.find((application) => application.id === nextApplicationId);
    const nextDataset = datasets.find((dataset) => dataset.application === nextApplication?.name);
    setSelectedApplicationId(nextApplicationId);
    setSelectedDatasetId(nextDataset?.id || "");
    setHasCompared(false);
    setComparisonError("");
  }

  function handleCompare(event) {
    event.preventDefault();
    if (evaluation1 === evaluation2) {
      setComparisonError(
        "Both evaluations use the same version. Select a different version for Evaluation 1 or Evaluation 2 before comparing.",
      );
      setHasCompared(false);
      return;
    }
    setComparisonError("");
    setHasCompared(true);
  }

  function updateEvaluation(setEvaluation) {
    return (event) => {
      setEvaluation(event.target.value);
      setHasCompared(false);
      setComparisonError("");
    };
  }

  return (
    <section aria-label="App version comparison" className={styles.page}>
      <header className={styles.pageHeader}>
        <h2 ref={headingRef} tabIndex={-1}>App Version Comparison</h2>
        <div aria-label="Evaluation legend" className={styles.legend}>
          <span><i className={styles.legendEvaluation1} />Evaluation1</span>
          <span><i className={styles.legendEvaluation2} />Evaluation2</span>
        </div>
      </header>

      <form className={styles.controls} onSubmit={handleCompare}>
        <label className={styles.field}>
          <span>App:</span>
          <select
            aria-label="Application"
            onChange={handleApplicationChange}
            value={selectedApplicationId}
          >
            <option value="">Select application</option>
            {applications.map((application) => (
              <option key={application.id} value={application.id}>{application.name}</option>
            ))}
          </select>
        </label>

        <label className={styles.field}>
          <span>Dataset:</span>
          <select
            aria-label="Dataset"
            disabled={!selectedApplication || isLoading || availableDatasets.length === 0}
            onChange={(event) => {
              setSelectedDatasetId(event.target.value);
              setHasCompared(false);
              setComparisonError("");
            }}
            value={selectedDatasetId}
          >
            {availableDatasets.length === 0
              ? <option value="">{isLoading ? "Loading datasets..." : "No datasets for this app"}</option>
              : availableDatasets.map((dataset) => (
                <option key={dataset.id} value={dataset.id}>{dataset.fileName}</option>
              ))}
          </select>
        </label>

        <label className={`${styles.field} ${styles.evaluation1Field}`}>
          <span>Evaluation 1:</span>
          <select
            aria-label="Evaluation 1 version"
            onChange={updateEvaluation(setEvaluation1)}
            value={evaluation1}
          >
            {evaluation1Versions.map((version) => <option key={version} value={version}>Version {version.slice(1)}</option>)}
          </select>
        </label>

        <label className={`${styles.field} ${styles.evaluation2Field}`}>
          <span>Evaluation 2:</span>
          <select
            aria-label="Evaluation 2 version"
            onChange={updateEvaluation(setEvaluation2)}
            value={evaluation2}
          >
            {evaluation2Versions.map((version) => <option key={version} value={version}>Version {version.slice(1)}</option>)}
          </select>
        </label>

        <button className={styles.compareButton} disabled={!selectedApplication || !selectedDataset} type="submit">
          Compare
        </button>
      </form>

      {comparisonError && (
        <p aria-live="polite" className={styles.error} role="alert">{comparisonError}</p>
      )}
      {loadError && <p aria-live="polite" className={styles.error}>{loadError}</p>}

      {!applications.length ? (
        <div className={styles.emptyState}>
          <h3>No registered applications</h3>
          <p>Register an application to compare its evaluation versions and metrics.</p>
        </div>
      ) : !isLoading && !loadError && availableDatasets.length === 0 ? (
        <div className={styles.emptyState}>
          <h3>No datasets for this application</h3>
          <p>Import a dataset for {selectedApplication?.name || "this application"} to compare evaluation results.</p>
        </div>
      ) : hasCompared && selectedApplication && selectedDataset ? (
        <>
          <section aria-label="Comparison summary" className={styles.summary}>
            <div className={styles.datasetSummary}>
              <strong>{selectedApplication.name}</strong>
              <span aria-hidden="true">→</span>
              <span>{selectedDataset.fileName}</span>
              <small>({evaluation1} → {evaluation2})</small>
            </div>
            <div className={styles.summaryStats}>
              <div><span>Evaluation1</span><strong className={styles.evaluation1Text}>94.8%</strong></div>
              <div><span>Evaluation2</span><strong className={styles.evaluation2Text}>91.4%</strong></div>
              <div><span>Test Cases</span><strong>2,450</strong></div>
              <div><span>Overall Score</span><strong className={styles.improvement}>↑ +3.4%</strong></div>
            </div>
          </section>

          <p className={styles.demoNote}>Illustrative comparison values — connect evaluation results to display live scores.</p>

          <div className={styles.metricGroups}>
            {groupedMetrics.map(([groupTitle, metrics]) => (
              <section
                aria-label={groupTitle}
                className={`${styles.metricGroup} ${styles[metricGroupClassNames[groupTitle]]}`}
                key={groupTitle}
              >
                <h3>{groupTitle}</h3>
                {groupTitle === "Safety Metrics" || groupTitle === "Standard NLP Metrics" ? (
                  <div className={styles.safetyGrid}>
                    {metrics.map((metric, index) => {
                      const values = getMetricValues(metric, index, evaluation1, evaluation2);
                      const firstNumber = parseFloat(values.first);
                      const secondNumber = parseFloat(values.second);
                      const isSafetyMetric = groupTitle === "Safety Metrics";
                      const isImproved = isSafetyMetric
                        ? secondNumber < firstNumber
                        : secondNumber > firstNumber;
                      const isDecimalScore = /bleu|rouge-l|meteor/i.test(metric);
                      const isSariScore = /sari/i.test(metric);
                      const delta = Math.abs(firstNumber - secondNumber).toFixed(
                        isDecimalScore ? 3 : isSariScore ? 1 : 2,
                      );
                      return (
                        <article className={styles.safetyItem} key={metric}>
                          <div className={styles.safetyItemHeader}>
                            <strong>{metric}</strong>
                            <span className={`${styles.safetyDelta}${isImproved ? "" : ` ${styles.safetyRegression}`}`}>
                              {isImproved ? (isSafetyMetric ? "↓" : "↑") : (isSafetyMetric ? "↑" : "↓")} {delta}{isSafetyMetric ? "%" : ""}
                            </span>
                          </div>
                          <div className={styles.safetyValues}>
                            <span>Evaluation1:</span>
                            <strong className={styles.evaluation1Text}>{values.first}</strong>
                          </div>
                          <div className={styles.safetyValues}>
                            <span>Evaluation2:</span>
                            <strong className={styles.evaluation2Text}>{values.second}</strong>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : groupTitle === "Quality Metrics" ? (
                  <div className={styles.chart}>
                    <div className={styles.chartAxis} aria-hidden="true">
                      <span>100%</span><span>75%</span><span>50%</span><span>25%</span><span>0%</span>
                    </div>
                    <div className={styles.chartBars}>
                      {metrics.map((metric, index) => {
                        const values = getMetricValues(metric, index, evaluation1, evaluation2);
                        return (
                          <div className={styles.chartItem} key={metric}>
                            <div className={styles.bars}>
                              <span
                                aria-label={`${metric}, Evaluation 1: ${values.first}`}
                                className={styles.barEvaluation1}
                                data-tooltip={`Evaluation 1: ${values.first}`}
                                role="img"
                                style={{ height: `${values.firstWidth}%` }}
                                tabIndex={0}
                              />
                              <span
                                aria-label={`${metric}, Evaluation 2: ${values.second}`}
                                className={styles.barEvaluation2}
                                data-tooltip={`Evaluation 2: ${values.second}`}
                                role="img"
                                style={{ height: `${values.secondWidth}%` }}
                                tabIndex={0}
                              />
                            </div>
                            <span className={styles.chartLabel}>{metric}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className={styles.metricList}>
                    {metrics.map((metric, index) => {
                      const values = getMetricValues(metric, index, evaluation1, evaluation2);
                      const firstNumber = parseFloat(values.first);
                      const secondNumber = parseFloat(values.second);
                      const delta = Math.abs(firstNumber - secondNumber).toFixed(2);
                      return (
                        <article className={styles.metricItem} key={metric}>
                          <div className={styles.metricItemHeader}>
                            <strong>{metric}</strong>
                            <span className={styles.delta}>{firstNumber >= secondNumber ? "↑" : "↓"} {delta}</span>
                          </div>
                          <div className={styles.metricValue}>
                            <span>Evaluation1</span>
                            <div className={styles.track}><i className={styles.trackEvaluation1} style={{ width: `${values.firstWidth}%` }} /></div>
                            <strong>{values.first}</strong>
                          </div>
                          <div className={styles.metricValue}>
                            <span>Evaluation2</span>
                            <div className={styles.track}><i className={styles.trackEvaluation2} style={{ width: `${values.secondWidth}%` }} /></div>
                            <strong>{values.second}</strong>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}
