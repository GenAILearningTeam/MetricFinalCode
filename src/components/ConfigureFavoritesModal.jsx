import React, { useEffect, useMemo, useRef, useState } from "react";
import NavigationIcon from "./NavigationIcon.jsx";

export default function ConfigureFavoritesModal({
  application,
  isLoading,
  loadError,
  onClose,
  onSave,
}) {
  const closeButtonRef = useRef(null);

  const allMetrics = useMemo(
    () => (application?.categories || []).flatMap((category) => category.metrics || []),
    [application],
  );

  const initialSelectedIds = useMemo(
    () => allMetrics.filter((metric) => metric.isFavorite).map((metric) => metric.id),
    [allMetrics],
  );

  const [selectedIds, setSelectedIds] = useState(() => new Set(initialSelectedIds));
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    setSelectedIds(new Set(initialSelectedIds));
    setSaveError("");
  }, [initialSelectedIds]);

  useEffect(() => {
    closeButtonRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === "Escape" && !isSaving) {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSaving, onClose]);

  function toggleMetric(metricId) {
    setSelectedIds((previous) => {
      const next = new Set(previous);
      if (next.has(metricId)) {
        next.delete(metricId);
      } else {
        next.add(metricId);
      }
      return next;
    });
    if (saveError) setSaveError("");
  }

  async function handleSave() {
    if (!application) return;
    setIsSaving(true);
    setSaveError("");
    try {
      await onSave(application.id, Array.from(selectedIds));
      onClose();
    } catch {
      setSaveError("Unable to save favourites. Please check browser storage and try again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div
      className="favorites-modal-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isSaving) {
          onClose();
        }
      }}
      role="presentation"
    >
      <div
        aria-labelledby="configure-favorites-title"
        aria-modal="true"
        className="favorites-modal"
        role="dialog"
      >
        <header className="favorites-modal-header">
          <div className="favorites-modal-title-group">
            <span aria-hidden="true" className="favorites-modal-star">
              <NavigationIcon name="starFilled" />
            </span>
            <h3 id="configure-favorites-title">Configure Favorite Metrics</h3>
            {application?.name && (
              <span className="favorites-modal-app-badge">{application.name}</span>
            )}
          </div>
          <button
            aria-label="Close modal"
            className="favorites-modal-close"
            disabled={isSaving}
            onClick={onClose}
            ref={closeButtonRef}
            type="button"
          >
            <NavigationIcon name="close" />
          </button>
        </header>

        <div className="favorites-modal-body">
          {isLoading ? (
            <p className="favorites-modal-message">Loading mapped metrics...</p>
          ) : loadError ? (
            <p className="favorites-modal-message is-error">{loadError}</p>
          ) : allMetrics.length === 0 ? (
            <p className="favorites-modal-message">No metrics are mapped for this application yet.</p>
          ) : (
            <div className="favorites-modal-grid">
              {allMetrics.map((metric) => {
                const isSelected = selectedIds.has(metric.id);
                return (
                  <button
                    aria-label={`${isSelected ? "Remove" : "Add"} ${metric.name} ${isSelected ? "from" : "to"} ${application?.name || "application"} favourites`}
                    aria-pressed={isSelected}
                    className={`favorites-modal-item${isSelected ? " is-selected" : ""}`}
                    key={metric.id}
                    onClick={() => toggleMetric(metric.id)}
                    type="button"
                  >
                    <span className="favorites-modal-item-name">{metric.name}</span>
                    <span aria-hidden="true" className="favorites-modal-item-toggle">
                      <NavigationIcon name={isSelected ? "minus" : "plus"} />
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          {saveError && (
            <p aria-live="polite" className="favorites-modal-message is-error">
              {saveError}
            </p>
          )}
        </div>

        <footer className="favorites-modal-footer">
          <span className="favorites-modal-count">
            Selected Favorites: <strong>{selectedIds.size}</strong> / {allMetrics.length}
          </span>
          <div className="favorites-modal-actions">
            <button
              className="favorites-modal-cancel"
              disabled={isSaving}
              onClick={onClose}
              type="button"
            >
              Cancel
            </button>
            <button
              aria-busy={isSaving}
              className="favorites-modal-save"
              disabled={isSaving || isLoading || Boolean(loadError) || !application}
              onClick={handleSave}
              type="button"
            >
              {isSaving
                ? <span aria-hidden="true" className="button-spinner" />
                : <NavigationIcon name="check" />}
              {isSaving ? "Saving..." : "Save Favorites"}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
