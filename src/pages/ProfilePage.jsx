import React, { useEffect, useMemo, useState } from "react";
import EyeIcon from "../components/EyeIcon.jsx";
import NavigationIcon from "../components/NavigationIcon.jsx";
import { fetchUserProfile, updateUserPassword } from "../services/profileService.js";

function evaluatePasswordStrength(password) {
  if (!password) {
    return { label: "None", level: "none", percent: 0 };
  }

  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return { label: "Weak", level: "weak", percent: 25 };
  if (score === 2) return { label: "Fair", level: "fair", percent: 50 };
  if (score === 3) return { label: "Good", level: "good", percent: 75 };
  return { label: "Strong", level: "strong", percent: 100 };
}

function getUserInitials(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return (parts[0] || "US").slice(0, 2).toUpperCase();
}

export default function ProfilePage({ currentUser, loginCount, approvedApplications = [], onRunApplication }) {
  const isAdmin = currentUser?.designation === "Admin";
  const [activeTab, setActiveTab] = useState(() => isAdmin ? "security" : "app-access");
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [appSearch, setAppSearch] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState("");
  const [passwordStatus, setPasswordStatus] = useState("");
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  const username = currentUser?.username;

  useEffect(() => {
    setActiveTab(isAdmin ? "security" : "app-access");
  }, [isAdmin]);

  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
      setIsLoading(true);
      setLoadError("");
      try {
        const data = await fetchUserProfile(username);
        if (!cancelled) {
          setProfile(data);
        }
      } catch {
        if (!cancelled) {
          setLoadError("Unable to load profile details. Please try again.");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadProfile();
    return () => {
      cancelled = true;
    };
  }, [username]);

  const assignedApplications = [
    ...(profile?.assignedApplications || []),
    ...approvedApplications.map((application) => ({
      name: application.name,
      productOwner: application.productOwner,
      responsibleAiOfficer: application.aiOfficer,
    })),
  ].filter((application, index, list) =>
    list.findIndex((item) => item.name === application.name) === index,
  );

  const filteredApplications = useMemo(() => {
    const query = appSearch.trim().toLowerCase();
    if (!query) return assignedApplications;
    return assignedApplications.filter(
      (app) =>
        app.name.toLowerCase().includes(query) ||
        app.productOwner.toLowerCase().includes(query) ||
        app.responsibleAiOfficer.toLowerCase().includes(query),
    );
  }, [appSearch, assignedApplications]);

  const strength = useMemo(() => evaluatePasswordStrength(newPassword), [newPassword]);

  async function handlePasswordSubmit(event) {
    event.preventDefault();
    setPasswordFeedback("");
    setPasswordStatus("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordFeedback("Please fill in all password fields.");
      setPasswordStatus("error");
      return;
    }

    const hasMinLength = newPassword.length >= 8;
    const hasUppercase = /[A-Z]/.test(newPassword);
    const hasSymbol = /[^A-Za-z0-9]/.test(newPassword);

    if (!hasMinLength || !hasUppercase || !hasSymbol) {
      setPasswordFeedback(
        "New password must be at least 8 characters and include 1 uppercase letter and 1 symbol.",
      );
      setPasswordStatus("error");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordFeedback("New password and confirm new password do not match.");
      setPasswordStatus("error");
      return;
    }

    setIsUpdatingPassword(true);
    try {
      await updateUserPassword(username, currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowCurrentPassword(false);
      setShowNewPassword(false);
      setShowConfirmPassword(false);
      setPasswordFeedback("Password updated successfully.");
      setPasswordStatus("success");
    } catch (error) {
      setPasswordFeedback(error.message || "Unable to update password.");
      setPasswordStatus("error");
    } finally {
      setIsUpdatingPassword(false);
    }
  }

  const displayName = profile?.name || currentUser?.name || "User";
  const displayRole = profile?.roleTitle || currentUser?.designation || "Developer";
  const displayEmployeeId = profile?.employeeId || "BOB-AI-0000";
  const displayBranch = profile?.branch || "Baroda Corporate Centre (BKC)";

  return (
    <section className="profile-page" aria-label="Profile and access control">
      <article className="profile-summary-card">
        <div className="profile-avatar-wrapper">
          <span className="profile-large-avatar">{getUserInitials(displayName)}</span>
          <span aria-hidden="true" className="profile-avatar-badge">
            <NavigationIcon name="camera" />
          </span>
        </div>

        <div className="profile-identity">
          <h3>{displayName}</h3>
          <p className="profile-role">{displayRole}</p>
          <div className="profile-meta-list">
            <span className="profile-meta-item">
              <NavigationIcon name="badgeId" />
              <span>
                Employee ID: <strong>{displayEmployeeId}</strong>
              </span>
            </span>
            <span className="profile-meta-item">
              <NavigationIcon name="branch" />
              <span>
                Branch: <strong>{displayBranch}</strong>
              </span>
            </span>
          </div>
        </div>

        <dl className="profile-login-stat">
          <dt>Successful logins</dt>
          <dd>{loginCount}</dd>
        </dl>
      </article>

      <div className="profile-tabs" role="tablist" aria-label="Profile sections">
        {!isAdmin && (
          <button
            aria-controls="profile-panel-app-access"
            aria-selected={activeTab === "app-access"}
            className={`profile-tab${activeTab === "app-access" ? " is-active" : ""}`}
            id="profile-tab-app-access"
            onClick={() => setActiveTab("app-access")}
            role="tab"
            type="button"
          >
            App Access
          </button>
        )}
        <button
          aria-controls="profile-panel-security"
          aria-selected={activeTab === "security"}
          className={`profile-tab${activeTab === "security" ? " is-active" : ""}`}
          id="profile-tab-security"
          onClick={() => setActiveTab("security")}
          role="tab"
          type="button"
        >
          Security &amp; Password
        </button>
      </div>

      {!isAdmin && activeTab === "app-access" ? (
        <section
          aria-labelledby="profile-tab-app-access"
          className="profile-tab-card"
          id="profile-panel-app-access"
          role="tabpanel"
        >
          <header className="profile-card-header">
            <h4>Applications</h4>
            <p>Applications and model evaluation modules currently accessible under your credentials.</p>
          </header>

          <label className="profile-app-search">
            <NavigationIcon name="search" />
            <input
              aria-label="Search assigned applications"
              onChange={(event) => setAppSearch(event.target.value)}
              placeholder="Search assigned apps..."
              type="search"
              value={appSearch}
            />
          </label>

          {isLoading ? (
            <p className="profile-table-status">Loading assigned applications...</p>
          ) : loadError ? (
            <p className="profile-table-status is-error">{loadError}</p>
          ) : (
            <>
              <div className="profile-table-wrapper">
                <table className="profile-access-table">
                  <thead>
                    <tr>
                      <th scope="col">Application Name</th>
                      <th scope="col">Product Owner</th>
                      <th scope="col">Responsible AI Officer</th>
                      <th className="action-column" scope="col">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredApplications.length === 0 ? (
                      <tr>
                        <td className="profile-empty-row" colSpan={4}>
                          No assigned applications match your search.
                        </td>
                      </tr>
                    ) : (
                      filteredApplications.map((app) => (
                        <tr key={app.name}>
                          <td className="app-name-cell">{app.name}</td>
                          <td>{app.productOwner}</td>
                          <td>{app.responsibleAiOfficer}</td>
                          <td className="action-column">
                            <button
                              aria-label={`Run ${app.name} in Overview`}
                              className="profile-run-button"
                              onClick={() => onRunApplication(app.name)}
                              type="button"
                            >
                              Run
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <p className="profile-module-count">
                Showing <strong>{filteredApplications.length}</strong> of{" "}
                <strong>{assignedApplications.length}</strong> authorized modules
              </p>
            </>
          )}
        </section>
      ) : (
        <section
          aria-labelledby="profile-tab-security"
          className="profile-tab-card"
          id="profile-panel-security"
          role="tabpanel"
        >
          <header className="profile-card-header">
            <h4>Update Password</h4>
          </header>

          <form className="password-update-form" noValidate onSubmit={handlePasswordSubmit}>
            <div className="profile-field">
              <label htmlFor="profile-current-password">Current Password</label>
              <div className="profile-password-input">
                <input
                  autoComplete="current-password"
                  id="profile-current-password"
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  placeholder="Enter current password"
                  required
                  type={showCurrentPassword ? "text" : "password"}
                  value={currentPassword}
                />
                <button
                  aria-label={showCurrentPassword ? "Hide current password" : "Show current password"}
                  aria-pressed={showCurrentPassword}
                  className="visibility-button"
                  onClick={() => setShowCurrentPassword((visible) => !visible)}
                  type="button"
                >
                  <EyeIcon visible={showCurrentPassword} />
                </button>
              </div>
            </div>

            <div className="profile-password-row">
              <div className="profile-field">
                <label htmlFor="profile-new-password">New Password</label>
                <div className="profile-password-input">
                  <input
                    autoComplete="new-password"
                    id="profile-new-password"
                    onChange={(event) => setNewPassword(event.target.value)}
                    placeholder="Enter new strong password"
                    required
                    type={showNewPassword ? "text" : "password"}
                    value={newPassword}
                  />
                  <button
                    aria-label={showNewPassword ? "Hide new password" : "Show new password"}
                    aria-pressed={showNewPassword}
                    className="visibility-button"
                    onClick={() => setShowNewPassword((visible) => !visible)}
                    type="button"
                  >
                    <EyeIcon visible={showNewPassword} />
                  </button>
                </div>

                <div className="password-strength-track" aria-hidden="true">
                  <span
                    className={`password-strength-fill is-${strength.level}`}
                    style={{ width: `${strength.percent}%` }}
                  />
                </div>
                <div className="password-strength-meta">
                  <span>
                    Strength: <strong className={`is-${strength.level}`}>{strength.label}</strong>
                  </span>
                  <span className="password-requirements">Min 8 chars, 1 uppercase, 1 symbol</span>
                </div>
              </div>

              <div className="profile-field">
                <label htmlFor="profile-confirm-password">Confirm New Password</label>
                <div className="profile-password-input">
                  <input
                    autoComplete="new-password"
                    id="profile-confirm-password"
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Re-enter new password"
                    required
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                  />
                  <button
                    aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                    aria-pressed={showConfirmPassword}
                    className="visibility-button"
                    onClick={() => setShowConfirmPassword((visible) => !visible)}
                    type="button"
                  >
                    <EyeIcon visible={showConfirmPassword} />
                  </button>
                </div>
              </div>
            </div>

            {passwordFeedback && (
              <p
                aria-live="polite"
                className={`password-update-feedback is-${passwordStatus}`}
              >
                {passwordFeedback}
              </p>
            )}

            <div className="password-form-actions">
              <button
                aria-busy={isUpdatingPassword}
                className="update-password-button"
                disabled={isUpdatingPassword}
                type="submit"
              >
                {isUpdatingPassword && <span aria-hidden="true" className="button-spinner" />}
                {isUpdatingPassword ? "Updating..." : "Update Password"}
              </button>
            </div>
          </form>
        </section>
      )}
    </section>
  );
}
