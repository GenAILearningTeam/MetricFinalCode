import React, { useEffect, useRef, useState } from "react";
import NavigationIcon from "./NavigationIcon.jsx";

const ALLOWED_EXTENSIONS = [".pdf", ".csv", ".xlsx", ".xls", ".json"];
const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024;

function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function validateDatasetFile(file) {
  if (!file) return "Please select a dataset file to upload.";
  const lowerName = file.name.toLowerCase();
  const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  if (!hasValidExt) {
    return "Unsupported file format. Please upload PDF, CSV, Excel (.xlsx), or JSON.";
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return "File size exceeds the 25MB limit.";
  }
  return "";
}

export default function ImportDatasetModal({
  applications = [],
  defaultApplication = "",
  onClose,
  onUpload,
}) {
  const [targetApplication, setTargetApplication] = useState(defaultApplication);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef(null);
  const closeButtonRef = useRef(null);

  useEffect(() => {
    closeButtonRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === "Escape" && !isSubmitting) {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSubmitting, onClose]);

  function handleFilePicked(file) {
    if (!file) return;
    const validationError = validateDatasetFile(file);
    if (validationError) {
      setSelectedFile(null);
      setError(validationError);
      return;
    }
    setSelectedFile(file);
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!targetApplication) {
      setError("Please select a target application.");
      return;
    }
    const fileError = validateDatasetFile(selectedFile);
    if (fileError) {
      setError(fileError);
      return;
    }

    setIsSubmitting(true);
    setError("");
    try {
      await onUpload(targetApplication, selectedFile);
      onClose();
    } catch (uploadError) {
      setError(uploadError?.message || "Unable to upload dataset. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="dataset-modal-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
      role="presentation"
    >
      <div
        aria-labelledby="import-dataset-title"
        aria-modal="true"
        className="dataset-modal"
        role="dialog"
      >
        <header className="dataset-modal-header">
          <div className="dataset-modal-title-group">
            <span aria-hidden="true" className="dataset-modal-cloud-icon">
              <NavigationIcon name="uploadCloud" />
            </span>
            <h3 id="import-dataset-title">Import New Dataset</h3>
          </div>
          <button
            aria-label="Close modal"
            className="dataset-modal-close"
            disabled={isSubmitting}
            onClick={onClose}
            ref={closeButtonRef}
            type="button"
          >
            <NavigationIcon name="close" />
          </button>
        </header>

        <form className="dataset-modal-form" noValidate onSubmit={handleSubmit}>
          <div className="dataset-modal-body">
            <div className="dataset-modal-field">
              <label htmlFor="dataset-target-app">
                Target Application <span className="required-star">*</span>
              </label>
              <select
                id="dataset-target-app"
                onChange={(event) => {
                  setTargetApplication(event.target.value);
                  if (error) setError("");
                }}
                required
                value={targetApplication}
              >
                <option value="">Select application target...</option>
                {applications.map((appName) => (
                  <option key={appName} value={appName}>
                    {appName}
                  </option>
                ))}
              </select>
            </div>

            <div className="dataset-modal-field">
              <label htmlFor="dataset-file-input">
                Upload Dataset File <span className="required-star">*</span>
              </label>
              <div
                className={`dataset-dropzone${isDragging ? " is-dragging" : ""}${selectedFile ? " has-file" : ""}`}
                onClick={() => fileInputRef.current?.click()}
                onDragLeave={(event) => {
                  event.preventDefault();
                  setIsDragging(false);
                }}
                onDragOver={(event) => {
                  event.preventDefault();
                  setIsDragging(true);
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  setIsDragging(false);
                  const droppedFile = event.dataTransfer?.files?.[0];
                  handleFilePicked(droppedFile);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                role="button"
                tabIndex={0}
              >
                <input
                  accept=".pdf,.csv,.xlsx,.xls,.json"
                  className="visually-hidden"
                  id="dataset-file-input"
                  onChange={(event) => {
                    const chosenFile = event.target.files?.[0];
                    handleFilePicked(chosenFile);
                    event.target.value = "";
                  }}
                  ref={fileInputRef}
                  type="file"
                />
                <span aria-hidden="true" className="dataset-dropzone-icon">
                  <NavigationIcon name="fileUpload" />
                </span>
                {selectedFile ? (
                  <>
                    <strong className="dataset-dropzone-title">{selectedFile.name}</strong>
                    <span className="dataset-dropzone-subtitle">
                      {formatFileSize(selectedFile.size)} • Click or drop another file to replace
                    </span>
                  </>
                ) : (
                  <>
                    <strong className="dataset-dropzone-title">Click to browse or drop file here</strong>
                    <span className="dataset-dropzone-subtitle">
                      Supports PDF, CSV, Excel (.xlsx), or JSON (Max 25MB)
                    </span>
                  </>
                )}
              </div>
            </div>

            {error && (
              <p aria-live="polite" className="dataset-modal-error">
                {error}
              </p>
            )}
          </div>

          <footer className="dataset-modal-footer">
            <button
              className="dataset-modal-cancel"
              disabled={isSubmitting}
              onClick={onClose}
              type="button"
            >
              Cancel
            </button>
            <button
              aria-busy={isSubmitting}
              className="dataset-modal-submit"
              disabled={isSubmitting}
              type="submit"
            >
              {isSubmitting
                ? <span aria-hidden="true" className="button-spinner" />
                : <NavigationIcon name="uploadArrow" />}
              {isSubmitting ? "Uploading..." : "Submit & Upload"}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
