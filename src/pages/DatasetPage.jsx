import React, { useEffect, useMemo, useRef, useState } from "react";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import ImportDatasetModal from "../components/ImportDatasetModal.jsx";
import NavigationIcon from "../components/NavigationIcon.jsx";
import {
  deleteDataset,
  downloadDataset,
  fetchDatasets,
  uploadDataset,
} from "../services/datasetService.js";

export default function DatasetPage({ applications = [], onForwardToVersionCompare }) {
  const [datasets, setDatasets] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [fileSearch, setFileSearch] = useState("");
  const [appFilter, setAppFilter] = useState("All");
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [feedbackStatus, setFeedbackStatus] = useState("success");
  const [busyDatasetId, setBusyDatasetId] = useState(null);
  const [datasetToDelete, setDatasetToDelete] = useState(null);

  const headingRef = useRef(null);
  const importButtonRef = useRef(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setIsLoading(true);
      setLoadError("");
      try {
        const loaded = await fetchDatasets();
        if (!cancelled) {
          setDatasets(loaded);
        }
      } catch {
        if (!cancelled) {
          setLoadError("Unable to load datasets. Please try again.");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const appOptions = useMemo(
    () => applications.map((application) => application.name),
    [applications],
  );

  const filteredDatasets = useMemo(() => {
    const query = fileSearch.trim().toLowerCase();
    return datasets.filter((dataset) => {
      const matchesApp = appFilter === "All" || dataset.application === appFilter;
      if (!matchesApp) return false;
      if (!query) return true;
      const inName = dataset.fileName.toLowerCase().includes(query);
      const inApp = dataset.application.toLowerCase().includes(query);
      const inTags = Array.isArray(dataset.tags)
        && dataset.tags.some((tag) => String(tag).toLowerCase().includes(query));
      return inName || inApp || inTags;
    });
  }, [appFilter, datasets, fileSearch]);

  async function handleUploadDataset(targetApp, file) {
    const created = await uploadDataset(targetApp, file);
    setDatasets((previous) => [created, ...previous]);
    setFeedback(`Uploaded ${created.fileName} for ${created.application}.`);
    setFeedbackStatus("success");
  }

  async function handleDownload(dataset) {
    setBusyDatasetId(dataset.id);
    try {
      await downloadDataset(dataset);
      setFeedback(`Downloaded ${dataset.fileName}.`);
      setFeedbackStatus("success");
    } catch {
      setFeedback(`Unable to download ${dataset.fileName}.`);
      setFeedbackStatus("error");
    } finally {
      setBusyDatasetId(null);
    }
  }

  async function handleDelete(dataset) {
    setBusyDatasetId(dataset.id);
    try {
      await deleteDataset(dataset.id);
      setDatasets((previous) => previous.filter((item) => item.id !== dataset.id));
      setFeedback(`Deleted ${dataset.fileName}.`);
      setFeedbackStatus("success");
    } catch (error) {
      setFeedback(error?.message || `Unable to delete ${dataset.fileName}.`);
      setFeedbackStatus("error");
    } finally {
      setBusyDatasetId(null);
      setDatasetToDelete(null);
    }
  }

  function handleCloseImportModal() {
    setIsImportOpen(false);
    window.setTimeout(() => importButtonRef.current?.focus(), 0);
  }

  return (
    <section className="dataset-page" aria-label="Dataset management">
      <div className="dataset-page-header">
        <h2 ref={headingRef} tabIndex={-1}>
          Dataset Management
        </h2>
        <button
          className="import-dataset-button"
          onClick={() => setIsImportOpen(true)}
          ref={importButtonRef}
          type="button"
        >
          Import Dataset
        </button>
      </div>

      <div className="dataset-card">
        <div className="dataset-toolbar">
          <div className="dataset-toolbar-filters">
            <label className="dataset-search-input">
              <NavigationIcon name="search" />
              <input
                aria-label="Search dataset file name or tags"
                onChange={(event) => setFileSearch(event.target.value)}
                placeholder="Search file name or tags..."
                type="search"
                value={fileSearch}
              />
            </label>

            <label className="dataset-app-filter">
              <span>App Filter:</span>
              <select
                aria-label="Filter datasets by application"
                onChange={(event) => setAppFilter(event.target.value)}
                value={appFilter}
              >
                <option value="All">All Applications</option>
                {appOptions.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <p className="dataset-count-summary">
            Showing <strong>{filteredDatasets.length}</strong> of{" "}
            <strong>{datasets.length}</strong> Datasets
          </p>
        </div>

        {feedback && (
          <p aria-live="polite" className={`dataset-feedback is-${feedbackStatus}`}>
            {feedback}
          </p>
        )}

        {isLoading ? (
          <p className="dataset-status-message">Loading datasets...</p>
        ) : loadError ? (
          <p className="dataset-status-message is-error">{loadError}</p>
        ) : (
          <div className="dataset-table-wrapper">
            <table className="dataset-table">
              <thead>
                <tr>
                  <th scope="col">File Name</th>
                  <th scope="col">Application</th>
                  <th scope="col">Upload Date &amp; Time</th>
                  <th className="actions-column" scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredDatasets.length === 0 ? (
                  <tr>
                    <td className="dataset-empty-row" colSpan={4}>
                      No datasets match your filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredDatasets.map((dataset) => {
                    const isBusy = busyDatasetId === dataset.id;
                    return (
                      <tr key={dataset.id}>
                        <td className="dataset-filename-cell">{dataset.fileName}</td>
                        <td>{dataset.application}</td>
                        <td className="dataset-date-cell">{dataset.uploadedDisplay}</td>
                        <td className="actions-column">
                          <div className="dataset-row-actions">
                            <button
                              aria-label={`Open ${dataset.fileName} in Version Compare`}
                              className="dataset-icon-btn is-forward"
                              disabled={isBusy}
                              onClick={() => onForwardToVersionCompare(dataset)}
                              title="Go to Version Compare"
                              type="button"
                            >
                              <NavigationIcon name="forwardArrow" />
                            </button>
                            <button
                              aria-busy={isBusy}
                              aria-label={`Download ${dataset.fileName}`}
                              className="dataset-icon-btn is-download"
                              disabled={isBusy}
                              onClick={() => handleDownload(dataset)}
                              title="Download dataset"
                              type="button"
                            >
                              {isBusy
                                ? <span aria-hidden="true" className="button-spinner" />
                                : <NavigationIcon name="download" />}
                            </button>
                            <button
                              aria-label={`Delete ${dataset.fileName}`}
                              className="dataset-icon-btn is-delete"
                              disabled={isBusy}
                              onClick={() => setDatasetToDelete(dataset)}
                              title="Delete dataset"
                              type="button"
                            >
                              <NavigationIcon name="trash" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {isImportOpen && (
        <ImportDatasetModal
          applications={appOptions}
          defaultApplication={appFilter !== "All" ? appFilter : ""}
          onClose={handleCloseImportModal}
          onUpload={handleUploadDataset}
        />
      )}
      {datasetToDelete && (
        <ConfirmDialog
          cancelLabel="No"
          centered
          confirmLabel="Yes"
          description={`${datasetToDelete.fileName} — ${datasetToDelete.application}`}
          emphasizeDescription
          isBusy={busyDatasetId === datasetToDelete.id}
          onCancel={() => setDatasetToDelete(null)}
          onConfirm={() => handleDelete(datasetToDelete)}
          title="Are you sure you want to delete?"
        />
      )}
    </section>
  );
}
