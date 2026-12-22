import React, { useEffect, useMemo, useState } from "react";
import NavigationIcon from "../components/NavigationIcon.jsx";

function extractFavoriteIdsByApp(applications) {
  const result = {};
  applications.forEach((app) => {
    const ids = new Set();
    app.categories.forEach((category) => {
      category.metrics.forEach((metric) => {
        if (metric.isFavorite) {
          ids.add(metric.id);
        }
      });
    });
    result[app.id] = ids;
  });
  return result;
}

function setsEqual(firstSet, secondSet) {
  if (!firstSet || !secondSet || firstSet.size !== secondSet.size) return false;
  for (const item of firstSet) {
    if (!secondSet.has(item)) return false;
  }
  return true;
}

export default function FavouritesPage({
  applications = [],
  isLoading = false,
  loadError = "",
  onSaveApplicationFavorites,
  search = "",
}) {
  const [draftFavorites, setDraftFavorites] = useState(() => extractFavoriteIdsByApp(applications));
  const [savedFavorites, setSavedFavorites] = useState(() => extractFavoriteIdsByApp(applications));
  const [savingAppId, setSavingAppId] = useState(null);
  const [feedbackByApp, setFeedbackByApp] = useState({});

  useEffect(() => {
    const nextIds = extractFavoriteIdsByApp(applications);
    setSavedFavorites(nextIds);
    setDraftFavorites(
      Object.fromEntries(
        Object.entries(nextIds).map(([appId, ids]) => [appId, new Set(ids)]),
      ),
    );
  }, [applications]);

  const filteredApplications = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return applications;

    return applications
      .map((app) => {
        if (app.name.toLowerCase().includes(query)) {
          return app;
        }
        const matchingCategories = app.categories
          .map((category) => {
            if (category.title.toLowerCase().includes(query)) {
              return category;
            }
            const matchingMetrics = category.metrics.filter((metric) =>
              metric.name.toLowerCase().includes(query),
            );
            return matchingMetrics.length > 0 ? { ...category, metrics: matchingMetrics } : null;
          })
          .filter(Boolean);

        return matchingCategories.length > 0 ? { ...app, categories: matchingCategories } : null;
      })
      .filter(Boolean);
  }, [applications, search]);

  function handleToggleMetric(appId, metricId) {
    setDraftFavorites((previous) => {
      const nextSet = new Set(previous[appId] || []);
      if (nextSet.has(metricId)) {
        nextSet.delete(metricId);
      } else {
        nextSet.add(metricId);
      }
      return { ...previous, [appId]: nextSet };
    });

    setFeedbackByApp((previous) => {
      if (!previous[appId]) return previous;
      const next = { ...previous };
      delete next[appId];
      return next;
    });
  }

  async function handleSaveApplication(app) {
    const selectedIds = Array.from(draftFavorites[app.id] || []);
    setSavingAppId(app.id);

    try {
      await onSaveApplicationFavorites(app.id, selectedIds);
      setFeedbackByApp((previous) => ({
        ...previous,
        [app.id]: {
          status: "success",
          message: `Updated ${selectedIds.length} favourite ${selectedIds.length === 1 ? "metric" : "metrics"} for ${app.name}.`,
        },
      }));
    } catch {
      setFeedbackByApp((previous) => ({
        ...previous,
        [app.id]: {
          status: "error",
          message: "Unable to save favourites. Please check browser storage and try again.",
        },
      }));
    } finally {
      setSavingAppId(null);
    }
  }

  if (isLoading) {
    return (
      <section className="favourites-page" aria-label="Favourite metrics">
        <div className="dashboard-panel section-panel">
          <h3>Loading applications...</h3>
          <p>Fetching applications and their evaluation metrics.</p>
        </div>
      </section>
    );
  }

  if (loadError) {
    return (
      <section className="favourites-page" aria-label="Favourite metrics">
        <div className="dashboard-panel section-panel">
          <h3>Unable to load Favourites</h3>
          <p>{loadError}</p>
        </div>
      </section>
    );
  }

  if (filteredApplications.length === 0) {
    return (
      <section className="favourites-page" aria-label="Favourite metrics">
        <div className="dashboard-panel section-panel">
          <h3>No matching applications or metrics</h3>
          <p>Try a different search term or clear the search filter.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="favourites-page" aria-label="Favourite metrics">
      {filteredApplications.map((app) => {
        const currentSelected = draftFavorites[app.id] || new Set();
        const savedSelected = savedFavorites[app.id] || new Set();
        const isDirty = !setsEqual(currentSelected, savedSelected);
        const isSaving = savingAppId === app.id;
        const appFeedback = feedbackByApp[app.id];

        return (
          <article className="favourite-app-card" key={app.id} aria-labelledby={`fav-app-${app.id}`}>
            <header className="favourite-app-header">
              <div className="favourite-app-title-group">
                <h3 id={`fav-app-${app.id}`}>{app.name}</h3>
                {appFeedback && (
                  <p
                    aria-live="polite"
                    className={`favourite-app-feedback is-${appFeedback.status}`}
                  >
                    {appFeedback.message}
                  </p>
                )}
              </div>
              <div className="favourite-app-actions">
                <span className="selected-count-badge">
                  {currentSelected.size} Selected
                </span>
                <button
                  aria-busy={isSaving}
                  className={`favourite-save-button${isDirty ? " has-changes" : ""}`}
                  disabled={isSaving}
                  onClick={() => handleSaveApplication(app)}
                  type="button"
                >
                  {isSaving && <span aria-hidden="true" className="button-spinner" />}
                  {isSaving ? "Saving..." : "Save"}
                </button>
              </div>
            </header>

            <div className="favourite-categories">
              {app.categories.map((category) => (
                <section
                  aria-labelledby={`fav-cat-${app.id}-${category.id}`}
                  className="favourite-category"
                  key={category.id}
                >
                  <div className="favourite-category-heading">
                    <span className={`favourite-category-icon icon-tone-${category.icon}`}>
                      <NavigationIcon name={category.icon} />
                    </span>
                    <h4 id={`fav-cat-${app.id}-${category.id}`}>{category.title}</h4>
                  </div>

                  <div className="favourite-metrics-grid">
                    {category.metrics.map((metric) => {
                      const isSelected = currentSelected.has(metric.id);
                      return (
                        <button
                          aria-label={`${isSelected ? "Remove" : "Add"} ${metric.name} ${isSelected ? "from" : "to"} ${app.name} favourites`}
                          aria-pressed={isSelected}
                          className={`favourite-metric-chip${isSelected ? " is-selected" : ""}`}
                          key={metric.id}
                          onClick={() => handleToggleMetric(app.id, metric.id)}
                          type="button"
                        >
                          <span className="favourite-metric-name">{metric.name}</span>
                          <span aria-hidden="true" className="favourite-metric-toggle">
                            <NavigationIcon name={isSelected ? "minusCircle" : "plus"} />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          </article>
        );
      })}
    </section>
  );
}
