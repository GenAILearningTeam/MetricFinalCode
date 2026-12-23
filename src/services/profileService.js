import { demoUsers, storageKeys, syncRegisteredDemoUsers } from "../config/demoUsers.js";
import userProfilesData from "../data/userProfiles.json";

function readStoredPasswords() {
  try {
    const raw = localStorage.getItem(storageKeys.passwords);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function getActivePassword(username) {
  syncRegisteredDemoUsers();
  const defaultPassword = demoUsers[username]?.password;
  if (!defaultPassword) return null;
  const storedPasswords = readStoredPasswords();
  return typeof storedPasswords[username] === "string" && storedPasswords[username].length > 0
    ? storedPasswords[username]
    : defaultPassword;
}

/**
 * Fetches user profile details and assigned applications for App Access.
 * Backed by local dummy JSON; replace with a GET API call when backend endpoints are ready.
 */
export async function fetchUserProfile(username) {
  const profile = userProfilesData[username];
  if (profile) {
    return profile;
  }

  const fallbackUser = demoUsers[username];
  return {
    name: fallbackUser?.name || username || "User",
    roleTitle: fallbackUser?.designation || "Developer",
    employeeId: "BOB-AI-0000",
    branch: "Baroda Corporate Centre (BKC)",
    assignedApplications: [],
  };
}

/**
 * Validates and persists an updated password for the user.
 * Currently writes to browser storage; replace with a PUT/POST API call in production.
 */
export async function updateUserPassword(username, currentPassword, newPassword) {
  const activePassword = getActivePassword(username);
  if (!activePassword || currentPassword !== activePassword) {
    throw new Error("Current password is incorrect.");
  }

  if (newPassword === currentPassword) {
    throw new Error("New password must be different from your current password.");
  }

  const existing = readStoredPasswords();
  const updated = {
    ...existing,
    [username]: newPassword,
  };

  try {
    localStorage.setItem(storageKeys.passwords, JSON.stringify(updated));
  } catch {
    throw new Error("Unable to save password. Please enable browser storage and try again.");
  }

  return { updatedAt: new Date().toISOString() };
}
