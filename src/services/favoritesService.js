import { storageKeys } from "../config/demoUsers.js";
import defaultFavoritesData from "../data/favoriteMetrics.json";

function getUserStorageKey(username) {
  return `${storageKeys.favoriteMetrics}:${encodeURIComponent(username || "default")}`;
}

function readPersistedFavorites(username) {
  try {
    const raw = localStorage.getItem(getUserStorageKey(username));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

/**
 * Fetches applications and their metrics with current favourite flags.
 * Currently backed by local dummy JSON + per-user browser storage;
 * replace the body with a GET API call when backend endpoints are ready.
 */
export async function fetchApplicationFavorites(username) {
  const persistedByApp = readPersistedFavorites(username);

  const applications = (defaultFavoritesData.applications || []).map((app) => {
    const savedMetricIds = Array.isArray(persistedByApp[app.id])
      ? new Set(persistedByApp[app.id])
      : null;

    return {
      ...app,
      categories: app.categories.map((category) => ({
        ...category,
        metrics: category.metrics.map((metric) => ({
          ...metric,
          isFavorite: savedMetricIds ? savedMetricIds.has(metric.id) : Boolean(metric.isFavorite),
        })),
      })),
    };
  });

  return { applications };
}

/**
 * Persists the updated list of favourite metric IDs for a given application.
 * Currently writes to per-user browser storage;
 * replace the body with a PUT/POST API call when backend endpoints are ready.
 */
export async function saveApplicationFavorites(username, applicationId, favoriteMetricIds) {
  const storageKey = getUserStorageKey(username);
  const existing = readPersistedFavorites(username);
  const updated = {
    ...existing,
    [applicationId]: [...favoriteMetricIds],
  };

  localStorage.setItem(storageKey, JSON.stringify(updated));

  return {
    applicationId,
    favoriteMetricIds: [...favoriteMetricIds],
    updatedAt: new Date().toISOString(),
  };
}
