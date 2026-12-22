import { storageKeys } from "../config/demoUsers.js";
import seedDatasets from "../data/datasets.json";

const API_BASE = "/api/datasets";

function formatUploadTimestamp(date = new Date()) {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const month = months[date.getMonth()];
  const day = String(date.getDate()).padStart(2, "0");
  const year = date.getFullYear();
  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const period = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  return `${month} ${day}, ${year} ${String(hours).padStart(2, "0")}:${minutes} ${period}`;
}

function readFallbackDatasets() {
  try {
    const raw = localStorage.getItem(storageKeys.datasets);
    if (!raw) {
      localStorage.setItem(storageKeys.datasets, JSON.stringify(seedDatasets));
      return [...seedDatasets];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...seedDatasets];
  } catch {
    return [...seedDatasets];
  }
}

function writeFallbackDatasets(datasets) {
  localStorage.setItem(storageKeys.datasets, JSON.stringify(datasets));
}

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const commaIndex = result.indexOf(",");
      resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result);
    };
    reader.onerror = () => reject(new Error("Unable to read selected file."));
    reader.readAsDataURL(file);
  });
}

function triggerBrowserDownload(blob, fileName) {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

/**
 * Fetches all uploaded datasets from the datasets folder API,
 * falling back to browser storage when served purely statically.
 */
export async function fetchDatasets() {
  try {
    const response = await fetch(API_BASE);
    const contentType = response.headers.get("content-type") || "";
    if (response.ok && contentType.includes("application/json")) {
      const data = await response.json();
      return Array.isArray(data?.datasets) ? data.datasets : [];
    }
  } catch {
    // Fallback below when backend middleware is not active.
  }

  return readFallbackDatasets();
}

/**
 * Uploads a dataset file for the selected application and stores it in the datasets folder.
 */
export async function uploadDataset(application, file) {
  const contentBase64 = await readFileAsBase64(file);

  try {
    const response = await fetch(API_BASE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fileName: file.name,
        application,
        mimeType: file.type || "application/octet-stream",
        contentBase64,
      }),
    });

    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || "Unable to upload dataset.");
      }
      return data.dataset;
    }
  } catch (error) {
    if (error instanceof Error && error.message !== "Failed to fetch") {
      throw error;
    }
  }

  const now = new Date();
  const ext = file.name.includes(".") ? file.name.split(".").pop().toLowerCase() : "";
  const fallbackDataset = {
    id: `ds-${Date.now()}`,
    fileName: file.name,
    storedFileName: file.name,
    application,
    uploadedAt: now.toISOString(),
    uploadedDisplay: formatUploadTimestamp(now),
    mimeType: file.type || "application/octet-stream",
    tags: [application.toLowerCase(), ext].filter(Boolean),
    contentBase64,
  };

  const existing = readFallbackDatasets();
  writeFallbackDatasets([fallbackDataset, ...existing]);
  return fallbackDataset;
}

/**
 * Downloads the stored dataset file.
 */
export async function downloadDataset(dataset) {
  try {
    const response = await fetch(`${API_BASE}/${encodeURIComponent(dataset.id)}/download`);
    const contentType = response.headers.get("content-type") || "";
    if (response.ok && !contentType.includes("text/html")) {
      const blob = await response.blob();
      triggerBrowserDownload(blob, dataset.fileName);
      return;
    }
  } catch {
    // Fallback below when backend middleware is not active.
  }

  if (dataset.contentBase64) {
    const byteString = atob(dataset.contentBase64);
    const bytes = new Uint8Array(byteString.length);
    for (let i = 0; i < byteString.length; i += 1) {
      bytes[i] = byteString.charCodeAt(i);
    }
    triggerBrowserDownload(new Blob([bytes], { type: dataset.mimeType || "application/octet-stream" }), dataset.fileName);
    return;
  }

  const fallbackText = `Dataset: ${dataset.fileName}\nApplication: ${dataset.application}\nUploaded: ${dataset.uploadedDisplay}\n`;
  triggerBrowserDownload(new Blob([fallbackText], { type: dataset.mimeType || "text/plain" }), dataset.fileName);
}

/**
 * Deletes the dataset from the datasets folder and metadata index.
 */
export async function deleteDataset(datasetId) {
  try {
    const response = await fetch(`${API_BASE}/${encodeURIComponent(datasetId)}`, {
      method: "DELETE",
    });
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || "Unable to delete dataset.");
      }
      return data;
    }
  } catch (error) {
    if (error instanceof Error && error.message !== "Failed to fetch") {
      throw error;
    }
  }

  const existing = readFallbackDatasets();
  writeFallbackDatasets(existing.filter((item) => item.id !== datasetId));
  return { deletedId: datasetId };
}
