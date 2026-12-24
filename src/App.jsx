import React, { useState } from "react";
import applicationMetrics from "./data/applicationMetrics.json";
import { applications, demoUsers, storageKeys } from "./config/demoUsers.js";
import DashboardPage from "./pages/DashboardPage.jsx";
import ForgotPasswordPage from "./pages/ForgotPasswordPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import { getActivePassword } from "./services/profileService.js";
import { readMetricDefinitions } from "./services/metricService.js";
function getMappingsStorageKey(username) {
  return `rai-model-evaluator-metric-mappings:${encodeURIComponent(username)}`;
}

function getThresholdMappingsStorageKey(username) {
  return `rai-model-evaluator-threshold-mappings:${encodeURIComponent(username)}`;
}

function getRegistrationsStorageKey(username) {
  return `rai-model-evaluator-registrations:${encodeURIComponent(username)}`;
}

const requestNotificationsStorageKey = "rai-model-evaluator-request-notifications";

function isSavedRegistration(application) {
  return Boolean(
    application &&
      typeof application.id === "string" &&
      typeof application.name === "string" &&
      (application.version === undefined || typeof application.version === "string") &&
      typeof application.description === "string" &&
      typeof application.apiEndpoint === "string" &&
      typeof application.requestPayload === "string" &&
      typeof application.aiOfficer === "string" &&
      typeof application.productOwner === "string" &&
      Array.isArray(application.metrics) &&
      application.metrics.every((metric) => typeof metric === "string") &&
      (application.status === undefined || typeof application.status === "string") &&
      (application.comment === undefined || typeof application.comment === "string"),
  );
}

function isSavedMetricMapping(mapping) {
  return Boolean(
    mapping &&
      typeof mapping.applicationId === "string" &&
      typeof mapping.applicationName === "string" &&
      Array.isArray(mapping.metricMappings) &&
      mapping.metricMappings.every(
        (metricMapping) =>
          metricMapping &&
          typeof metricMapping.metric === "string" &&
          typeof metricMapping.responseKey === "string" &&
            typeof metricMapping.groundTruthKey === "string" &&
            (metricMapping.parameterMappings === undefined || (
              Array.isArray(metricMapping.parameterMappings) &&
              metricMapping.parameterMappings.every((parameterMapping) =>
                parameterMapping &&
                typeof parameterMapping.parameter === "string" &&
                typeof parameterMapping.value === "string",
              )
            )),
      ),
  );
}

function isSavedThresholdMapping(mapping) {
  return Boolean(
    mapping &&
      typeof mapping.applicationId === "string" &&
      typeof mapping.applicationName === "string" &&
      (mapping.applicationThreshold === undefined || (
        typeof mapping.applicationThreshold === "number" &&
        Number.isFinite(mapping.applicationThreshold) &&
        mapping.applicationThreshold >= 0 &&
        mapping.applicationThreshold <= 1
      )) &&
      Array.isArray(mapping.metricThresholds) &&
      mapping.metricThresholds.every(
        (metricThreshold) =>
          metricThreshold &&
          typeof metricThreshold.metric === "string" &&
          typeof metricThreshold.value === "number" &&
          Number.isFinite(metricThreshold.value) &&
          metricThreshold.value >= 0 &&
          metricThreshold.value <= 1,
      ),
  );
}

function App() {
  const [screen, setScreen] = useState("login");
  const [activePage, setActivePage] = useState("Overview");
  const [firstLogin, setFirstLogin] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [loginCount, setLoginCount] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [feedbackStatus, setFeedbackStatus] = useState("");
  const [search, setSearch] = useState("");
  const [selectedApplication, setSelectedApplication] = useState(applications[0]);
  const [selectedRange, setSelectedRange] = useState("Last 30 days");
  const [favoriteApplications, setFavoriteApplications] = useState([]);
  const [registeredApplications, setRegisteredApplications] = useState([]);
  const [adminApplications, setAdminApplications] = useState([]);
  const [approvedApplications, setApprovedApplications] = useState([]);
  const [requestNotifications, setRequestNotifications] = useState([]);
  const [metricMappings, setMetricMappings] = useState([]);
  const [thresholdMappings, setThresholdMappings] = useState([]);
  const [metricDefinitions] = useState(readMetricDefinitions);
  const [dashboardFeedback, setDashboardFeedback] = useState("");

  function handleLoginSubmit(event) {
    event.preventDefault();
    if (!event.currentTarget.checkValidity()) {
      event.currentTarget.reportValidity();
      return;
    }

    const formData = new FormData(event.currentTarget);
    const username = formData.get("username");
    const activePassword = getActivePassword(username);
    const user = demoUsers[username];
    if (!user || !activePassword || formData.get("password") !== activePassword) {
      setFeedback("Please enter valid credentials.");
      setFeedbackStatus("error");
      return;
    }

    try {
      const loginCountKey = `${storageKeys.loginCount}:${encodeURIComponent(username)}`;
      const favoritesKey = `${storageKeys.favorites}:${encodeURIComponent(username)}`;
      const registrationsKey = getRegistrationsStorageKey(username);
      const mappingsKey = getMappingsStorageKey(username);
      const previousCount = Number(localStorage.getItem(loginCountKey) || 0);
      if (!Number.isSafeInteger(previousCount) || previousCount < 0) {
        throw new Error("The saved login count is invalid.");
      }

      const savedFavorites = JSON.parse(localStorage.getItem(favoritesKey) || "[]");
      if (!Array.isArray(savedFavorites) || savedFavorites.some((app) => !applications.includes(app))) {
        throw new Error("The saved favorites are invalid.");
      }

      const savedRegistrations = JSON.parse(localStorage.getItem(registrationsKey) || "[]");
      if (!Array.isArray(savedRegistrations) || !savedRegistrations.every(isSavedRegistration)) {
        throw new Error("The saved application registrations are invalid.");
      }

      const registeredIds = new Set(savedRegistrations.map((application) => application.id));
      const savedMappings = JSON.parse(localStorage.getItem(mappingsKey) || "[]");
      if (
        !Array.isArray(savedMappings) ||
        !savedMappings.every(isSavedMetricMapping) ||
        savedMappings.some((mapping) => !registeredIds.has(mapping.applicationId))
      ) {
        throw new Error("The saved metric mappings are invalid.");
      }

      const savedAdminApplications = user.designation === "Admin"
        ? Object.entries(demoUsers).flatMap(([ownerUsername, owner]) => {
            const ownerRegistrations = JSON.parse(
              localStorage.getItem(getRegistrationsStorageKey(ownerUsername)) || "[]",
            );
            if (!Array.isArray(ownerRegistrations) || !ownerRegistrations.every(isSavedRegistration)) {
              throw new Error(`Saved registrations for ${ownerUsername} are invalid.`);
            }
            return ownerRegistrations.map((application) => ({
              ...application,
              ownerUsername,
              registeredBy: owner.name || ownerUsername,
            }));
          })
        : [];
      const savedThresholdMappingsValue = user.designation === "Admin"
        ? JSON.parse(localStorage.getItem(getThresholdMappingsStorageKey(username)) || "[]")
        : [];
      const adminApplicationIds = new Set(savedAdminApplications.map((application) => application.id));
      if (
        !Array.isArray(savedThresholdMappingsValue) ||
        !savedThresholdMappingsValue.every(isSavedThresholdMapping)
      ) {
        throw new Error("The saved threshold mappings are invalid.");
      }
      const savedThresholdMappings = savedThresholdMappingsValue.filter((mapping) =>
        adminApplicationIds.has(mapping.applicationId),
      );

      const allRegistrations = Object.entries(demoUsers).flatMap(([ownerUsername, owner]) => {
        const ownerRegistrations = ownerUsername === username
          ? savedRegistrations
          : JSON.parse(localStorage.getItem(getRegistrationsStorageKey(ownerUsername)) || "[]");
        if (!Array.isArray(ownerRegistrations) || !ownerRegistrations.every(isSavedRegistration)) {
          throw new Error(`Saved registrations for ${ownerUsername} are invalid.`);
        }
        return ownerRegistrations.map((application) => ({
          ...application,
          ownerUsername,
          registeredBy: owner.name || ownerUsername,
        }));
      });
      const accessibleApprovedApplications = allRegistrations.filter((application) =>
        application.status === "Approved" && (
          application.ownerUsername === username ||
          application.productOwner.trim().toLocaleLowerCase() === String(user.name || username).trim().toLocaleLowerCase() ||
          application.productOwner.trim().toLocaleLowerCase() === username.toLocaleLowerCase()
        ),
      );
      const savedRequestNotifications = JSON.parse(localStorage.getItem(requestNotificationsStorageKey) || "[]");
      if (!Array.isArray(savedRequestNotifications)) {
        throw new Error("Saved request notifications are invalid.");
      }

      const nextCount = previousCount + 1;
      localStorage.setItem(loginCountKey, String(nextCount));
      setCurrentUser({ username, ...user });
      setLoginCount(nextCount);
      setFavoriteApplications(savedFavorites);
      setRegisteredApplications(savedRegistrations);
      setAdminApplications(savedAdminApplications);
      setApprovedApplications(accessibleApprovedApplications);
      setRequestNotifications(savedRequestNotifications);
      setMetricMappings(savedMappings);
      setThresholdMappings(savedThresholdMappings);
      setSelectedApplication(savedFavorites[0] || applications[0]);
      setSelectedRange("Last 30 days");
      setDashboardFeedback("");
      setFirstLogin(username === "Admin1234");
      setActivePage("Overview");
      setFeedback("");
      setFeedbackStatus("");
      setScreen("dashboard");
    } catch {
      setFeedback("Unable to save your login. Please enable browser storage and try again.");
      setFeedbackStatus("error");
    }
  }

  function handleForgotPasswordSubmit(event) {
    event.preventDefault();
    setFeedback("Password reset is not connected to an email service yet.");
    setFeedbackStatus("error");
  }

  function showForgotPassword() {
    setFeedback("");
    setFeedbackStatus("");
    setScreen("forgot-password");
  }

  function showLogin() {
    setFeedback("");
    setFeedbackStatus("");
    setCurrentUser(null);
    setFirstLogin(false);
    setScreen("login");
  }

  function navigateTo(label) {
    if (label === "Logout") {
      showLogin();
      return;
    }
    setActivePage(label);
  }

  function toggleFavorite() {
    const nextFavorites = favoriteApplications.includes(selectedApplication)
      ? favoriteApplications.filter((application) => application !== selectedApplication)
      : [...favoriteApplications, selectedApplication];

    try {
      const favoritesKey = `${storageKeys.favorites}:${encodeURIComponent(currentUser.username)}`;
      localStorage.setItem(favoritesKey, JSON.stringify(nextFavorites));
      setFavoriteApplications(nextFavorites);
      setDashboardFeedback(
        nextFavorites.includes(selectedApplication)
          ? `${selectedApplication} added to Favourites.`
          : `${selectedApplication} removed from Favourites.`,
      );
    } catch {
      setDashboardFeedback("Unable to save Favourites. Please enable browser storage and try again.");
    }
  }

  function registerApplication(application) {
    const duplicate = registeredApplications.some(
      (registered) => registered.name.toLocaleLowerCase() === application.name.toLocaleLowerCase(),
    );
    if (duplicate) {
      return { status: "error", message: "An application with this name is already registered." };
    }

    const nextApplications = [
      ...registeredApplications,
      {
        ...application,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        status: "Pending",
        comment: "",
      },
    ];

    try {
      const key = `rai-model-evaluator-registrations:${encodeURIComponent(currentUser.username)}`;
      const notification = {
        id: `request-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        audience: "admin",
        severity: "info",
        title: `New application request: ${application.name}`,
        timeAgo: "Just now",
        metadata: [
          { label: "Application", value: application.name },
          { label: "Developer", value: currentUser.name || currentUser.username },
          { label: "Status", value: "Pending approval" },
        ],
        detailsHeading: "Application registration request",
        description: `${currentUser.name || currentUser.username} submitted ${application.name} for admin review.`,
      };
      const nextNotifications = [notification, ...requestNotifications];
      localStorage.setItem(key, JSON.stringify(nextApplications));
      localStorage.setItem(requestNotificationsStorageKey, JSON.stringify(nextNotifications));
      setRegisteredApplications(nextApplications);
      setRequestNotifications(nextNotifications);
      return { status: "success", message: `${application.name} registered successfully.` };
    } catch {
      return {
        status: "error",
        message: "Unable to save the application. Please enable browser storage and try again.",
      };
    }
  }

  function updateApplication(id, application) {
    const duplicate = registeredApplications.some(
      (registered) =>
        registered.id !== id &&
        registered.name.toLocaleLowerCase() === application.name.toLocaleLowerCase(),
    );
    if (duplicate) {
      return { status: "error", message: "An application with this name is already registered." };
    }

    const existingApplication = registeredApplications.find((registered) => registered.id === id);
    if (!existingApplication) {
      return { status: "error", message: "This application no longer exists. Refresh the list and try again." };
    }

    const nextApplications = [
      ...registeredApplications.filter((registered) => registered.id !== id),
      { ...existingApplication, ...application, id },
    ];
    const savedMapping = metricMappings.find((mapping) => mapping.applicationId === id);
    const nextMappings = savedMapping
      ? [
          ...metricMappings.filter((mapping) => mapping.applicationId !== id),
          {
            ...savedMapping,
            applicationName: application.name,
            metricMappings: savedMapping.metricMappings.filter((mapping) =>
              application.metrics.includes(mapping.metric),
            ),
          },
        ].filter((mapping) => mapping.metricMappings.length > 0)
      : metricMappings;

    try {
      const key = `rai-model-evaluator-registrations:${encodeURIComponent(currentUser.username)}`;
      localStorage.setItem(key, JSON.stringify(nextApplications));
      localStorage.setItem(getMappingsStorageKey(currentUser.username), JSON.stringify(nextMappings));
      setRegisteredApplications(nextApplications);
      setMetricMappings(nextMappings);
      return { status: "success", message: `${application.name} updated successfully.` };
    } catch {
      return {
        status: "error",
        message: "Unable to save the changes. Please enable browser storage and try again.",
      };
    }
  }

  function removeApplication(id) {
    const application = registeredApplications.find((item) => item.id === id);
    if (!application) {
      return { status: "error", message: "This application no longer exists. Refresh the list and try again." };
    }
    const nextApplications = registeredApplications.filter((application) => application.id !== id);
    const nextMappings = metricMappings.filter((mapping) => mapping.applicationId !== id);
    try {
      const key = `rai-model-evaluator-registrations:${encodeURIComponent(currentUser.username)}`;
      localStorage.setItem(key, JSON.stringify(nextApplications));
      localStorage.setItem(getMappingsStorageKey(currentUser.username), JSON.stringify(nextMappings));
      setRegisteredApplications(nextApplications);
      setMetricMappings(nextMappings);
      return { status: "success", message: `${application.name} and its metric mapping were deleted.` };
    } catch {
      return {
        status: "error",
        message: "Unable to remove the application. Please enable browser storage and try again.",
      };
    }
  }

  function updateAdminApplication(application, updates) {
    const ownerUsername = application.ownerUsername;
    if (!demoUsers[ownerUsername]) {
      return { status: "error", message: "The application owner could not be found." };
    }

    try {
      const key = getRegistrationsStorageKey(ownerUsername);
      const ownerApplications = JSON.parse(localStorage.getItem(key) || "[]");
      if (!Array.isArray(ownerApplications) || !ownerApplications.every(isSavedRegistration)) {
        throw new Error(`Saved registrations for ${ownerUsername} are invalid.`);
      }

      const existingApplication = ownerApplications.find((item) => item.id === application.id);
      if (!existingApplication) {
        return { status: "error", message: "This application no longer exists. Refresh the list and try again." };
      }

      const duplicate = ownerApplications.some(
        (item) => item.id !== application.id && item.name.toLocaleLowerCase() === updates.name.toLocaleLowerCase(),
      );
      if (duplicate) {
        return { status: "error", message: "An application with this name is already registered." };
      }

      const updatedApplication = { ...existingApplication, ...updates, id: application.id };
      const nextOwnerApplications = ownerApplications.map((item) =>
        item.id === application.id ? updatedApplication : item,
      );
      const nextThresholdMappings = thresholdMappings
        .map((mapping) =>
          mapping.applicationId !== application.id
            ? mapping
            : {
                ...mapping,
                applicationName: updates.name,
                metricThresholds: mapping.metricThresholds.filter((threshold) =>
                  updates.metrics.includes(threshold.metric),
                ),
              },
        )
        .filter((mapping) => mapping.applicationId !== application.id || mapping.metricThresholds.length > 0);
      localStorage.setItem(key, JSON.stringify(nextOwnerApplications));
      localStorage.setItem(
        getThresholdMappingsStorageKey(currentUser.username),
        JSON.stringify(nextThresholdMappings),
      );
      setThresholdMappings(nextThresholdMappings);
      setAdminApplications((previous) =>
        previous.map((item) =>
          item.ownerUsername === ownerUsername && item.id === application.id
            ? { ...updatedApplication, ownerUsername, registeredBy: demoUsers[ownerUsername].name || ownerUsername }
            : item,
        ),
      );
      return { status: "success", message: `${updates.name} updated successfully.` };
    } catch (error) {
      console.error("Unable to update admin application.", error);
      return {
        status: "error",
        message: "Unable to save the changes. Please enable browser storage and try again.",
      };
    }
  }

  function updateRequestStatus(application, status, comment = "") {
    const ownerUsername = application.ownerUsername;
    if (!demoUsers[ownerUsername]) {
      return { status: "error", message: "The application owner could not be found." };
    }
    if (status === "Declined" && !comment.trim()) {
      return { status: "error", message: "Add a reason before referring this request." };
    }

    try {
      const key = getRegistrationsStorageKey(ownerUsername);
      const ownerApplications = JSON.parse(localStorage.getItem(key) || "[]");
      if (!Array.isArray(ownerApplications) || !ownerApplications.every(isSavedRegistration)) {
        throw new Error(`Saved registrations for ${ownerUsername} are invalid.`);
      }
      const existingApplication = ownerApplications.find((item) => item.id === application.id);
      if (!existingApplication) {
        return { status: "error", message: "This request no longer exists. Refresh the list and try again." };
      }

      const updatedApplication = { ...existingApplication, status, comment: comment.trim() };
      const nextOwnerApplications = ownerApplications.map((item) =>
        item.id === application.id ? updatedApplication : item,
      );
      const notification = {
        id: `request-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        audience: ownerUsername,
        severity: "info",
        title: `Application request ${status.toLocaleLowerCase()}: ${application.name}`,
        timeAgo: "Just now",
        metadata: [
          { label: "Application", value: application.name },
          { label: "Status", value: status },
        ],
        detailsHeading: status === "Approved"
          ? "Registration approved"
          : status === "Rejected"
            ? "Registration rejected"
            : "Reason for referral",
        description: status === "Approved"
          ? `${application.name} has been approved and is now available in your application access.`
          : status === "Rejected"
            ? `${application.name} has been rejected.`
            : comment.trim(),
      };
      const nextNotifications = [notification, ...requestNotifications];
      localStorage.setItem(key, JSON.stringify(nextOwnerApplications));
      localStorage.setItem(requestNotificationsStorageKey, JSON.stringify(nextNotifications));
      setAdminApplications((previous) => previous.map((item) =>
        item.ownerUsername === ownerUsername && item.id === application.id
          ? { ...updatedApplication, ownerUsername, registeredBy: demoUsers[ownerUsername].name || ownerUsername }
          : item,
      ));
      setRequestNotifications(nextNotifications);
      return { status: "success", message: `${application.name} ${status.toLocaleLowerCase()}.` };
    } catch {
      return { status: "error", message: "Unable to save the decision. Please enable browser storage and try again." };
    }
  }

  function removeAdminApplication(application) {
    const ownerUsername = application.ownerUsername;
    if (!demoUsers[ownerUsername]) {
      return { status: "error", message: "The application owner could not be found." };
    }

    try {
      const key = getRegistrationsStorageKey(ownerUsername);
      const ownerApplications = JSON.parse(localStorage.getItem(key) || "[]");
      if (!Array.isArray(ownerApplications) || !ownerApplications.every(isSavedRegistration)) {
        throw new Error(`Saved registrations for ${ownerUsername} are invalid.`);
      }

      if (!ownerApplications.some((item) => item.id === application.id)) {
        return { status: "error", message: "This application no longer exists. Refresh the list and try again." };
      }

      const nextThresholdMappings = thresholdMappings.filter(
        (mapping) => mapping.applicationId !== application.id,
      );
      localStorage.setItem(
        key,
        JSON.stringify(ownerApplications.filter((item) => item.id !== application.id)),
      );
      localStorage.setItem(
        getThresholdMappingsStorageKey(currentUser.username),
        JSON.stringify(nextThresholdMappings),
      );
      setAdminApplications((previous) =>
        previous.filter((item) => !(item.ownerUsername === ownerUsername && item.id === application.id)),
      );
      setThresholdMappings(nextThresholdMappings);
      return { status: "success", message: `${application.name} deleted.` };
    } catch (error) {
      console.error("Unable to remove admin application.", error);
      return {
        status: "error",
        message: "Unable to remove the application. Please enable browser storage and try again.",
      };
    }
  }

  function saveMetricMapping(mapping) {
    if (!registeredApplications.some((application) => application.id === mapping.applicationId)) {
      return { status: "error", message: "This application is no longer registered." };
    }

    const nextMappings = [
      ...metricMappings.filter((saved) => saved.applicationId !== mapping.applicationId),
      mapping,
    ];
    try {
      localStorage.setItem(getMappingsStorageKey(currentUser.username), JSON.stringify(nextMappings));
      setMetricMappings(nextMappings);
      return { status: "success", message: `${mapping.applicationName} metric mapping saved.` };
    } catch {
      return {
        status: "error",
        message: "Unable to save the mapping. Please enable browser storage and try again.",
      };
    }
  }

  function removeMetricMapping(applicationId) {
    const mapping = metricMappings.find((item) => item.applicationId === applicationId);
    if (!mapping) {
      return { status: "error", message: "This metric mapping no longer exists. Refresh the list and try again." };
    }
    const nextMappings = metricMappings.filter((mapping) => mapping.applicationId !== applicationId);
    try {
      localStorage.setItem(getMappingsStorageKey(currentUser.username), JSON.stringify(nextMappings));
      setMetricMappings(nextMappings);
      return { status: "success", message: `${mapping.applicationName} metric mapping deleted.` };
    } catch {
      return {
        status: "error",
        message: "Unable to delete the metric mapping. Please enable browser storage and try again.",
      };
    }
  }

  function saveThresholdMapping(mapping) {
    const application = adminApplications.find((item) => item.id === mapping.applicationId);
    if (!application) {
      return { status: "error", message: "This application is no longer registered." };
    }
    if (
      !Array.isArray(mapping.metricThresholds) ||
      mapping.metricThresholds.length === 0 ||
      !Number.isFinite(mapping.applicationThreshold) ||
      mapping.applicationThreshold < 0 ||
      mapping.applicationThreshold > 1 ||
      mapping.metricThresholds.some(
        (threshold) =>
          !application.metrics.includes(threshold.metric) ||
          !Number.isFinite(threshold.value) ||
          threshold.value < 0 ||
          threshold.value > 1,
      )
    ) {
      return { status: "error", message: "The threshold values are invalid. Refresh the page and try again." };
    }

    const nextMappings = [
      ...thresholdMappings.filter((saved) => saved.applicationId !== mapping.applicationId),
      mapping,
    ];
    try {
      localStorage.setItem(
        getThresholdMappingsStorageKey(currentUser.username),
        JSON.stringify(nextMappings),
      );
      setThresholdMappings(nextMappings);
      return { status: "success", message: `${mapping.applicationName} threshold mapping saved.` };
    } catch {
      return {
        status: "error",
        message: "Unable to save the threshold mapping. Please enable browser storage and try again.",
      };
    }
  }

  function removeThresholdMapping(applicationId) {
    const mapping = thresholdMappings.find((item) => item.applicationId === applicationId);
    if (!mapping) {
      return { status: "error", message: "This threshold mapping no longer exists. Refresh the list and try again." };
    }
    const nextMappings = thresholdMappings.filter((item) => item.applicationId !== applicationId);
    try {
      localStorage.setItem(
        getThresholdMappingsStorageKey(currentUser.username),
        JSON.stringify(nextMappings),
      );
      setThresholdMappings(nextMappings);
      return { status: "success", message: `${mapping.applicationName} threshold mapping deleted.` };
    } catch {
      return {
        status: "error",
        message: "Unable to delete the threshold mapping. Please enable browser storage and try again.",
      };
    }
  }

  async function exportReport() {
    const metrics = applicationMetrics[selectedApplication];
    try {
      const { jsPDF } = await import("jspdf");
      const report = new jsPDF();
      const pageWidth = report.internal.pageSize.getWidth();
      const pageHeight = report.internal.pageSize.getHeight();
      const left = 18;
      const right = pageWidth - 18;
      let y = 22;

      const ensureSpace = (height) => {
        if (y + height > pageHeight - 18) {
          report.addPage();
          y = 22;
        }
      };

      const addMetricGroup = (title, items, formatValue = (value) => value) => {
        ensureSpace(22 + items.length * 9);
        report.setFillColor(247, 232, 220);
        report.roundedRect(left, y - 5, right - left, 10, 2, 2, "F");
        report.setFont("helvetica", "bold");
        report.setFontSize(11);
        report.setTextColor(23, 42, 88);
        report.text(title, left + 3, y + 2);
        y += 14;

        items.forEach(({ label, value }) => {
          ensureSpace(9);
          report.setFont("helvetica", "normal");
          report.setFontSize(10);
          report.setTextColor(55, 59, 68);
          report.text(label, left + 3, y);
          report.text(String(formatValue(value)), right - 3, y, { align: "right" });
          report.setDrawColor(232, 228, 222);
          report.line(left, y + 3, right, y + 3);
          y += 9;
        });
        y += 5;
      };

      report.setFillColor(23, 42, 88);
      report.rect(0, 0, pageWidth, 39, "F");
      report.setFont("helvetica", "bold");
      report.setFontSize(18);
      report.setTextColor(255, 255, 255);
      report.text("Responsible AI Model Evaluator", left, 18);
      report.setFont("helvetica", "normal");
      report.setFontSize(10);
      report.text("Evaluation Report", left, 29);

      y = 51;
      report.setFont("helvetica", "bold");
      report.setFontSize(16);
      report.setTextColor(36, 41, 54);
      report.text(selectedApplication, left, y);
      y += 9;
      report.setFont("helvetica", "normal");
      report.setFontSize(10);
      report.setTextColor(85, 90, 101);
      report.text(`Date range: ${selectedRange}`, left, y);
      report.text(
        `Favourite: ${favoriteApplications.includes(selectedApplication) ? "Yes" : "No"}`,
        right,
        y,
        { align: "right" },
      );
      y += 12;

      ensureSpace(25);
      report.setFillColor(250, 246, 240);
      report.roundedRect(left, y - 5, right - left, 22, 3, 3, "F");
      const summaryColumns = [
        ["Overall Score", `${metrics.overallScore}%`],
        ["Total Cases", metrics.totalCases.toLocaleString()],
        ["Evaluated Cases", metrics.evaluatedCases.toLocaleString()],
        ["Flagged Cases", metrics.flaggedCases.toLocaleString()],
      ];
      const columnWidth = (right - left) / summaryColumns.length;
      summaryColumns.forEach(([label, value], index) => {
        const x = left + index * columnWidth + columnWidth / 2;
        report.setFont("helvetica", "normal");
        report.setFontSize(8);
        report.setTextColor(105, 110, 120);
        report.text(label, x, y);
        report.setFont("helvetica", "bold");
        report.setFontSize(11);
        report.setTextColor(36, 41, 54);
        report.text(String(value), x, y + 8, { align: "center" });
      });
      y += 29;

      addMetricGroup("Safety Metrics", metrics.safetyMetrics);
      addMetricGroup("Quality Metrics", metrics.qualityMetrics, (value) => `${value.toFixed(1)}%`);
      addMetricGroup("Standard NLP Metrics", metrics.nlpMetrics);
      addMetricGroup("Business Metrics", metrics.businessMetrics, (value) => `${value.toFixed(1)}%`);

      const fileName = `${selectedApplication.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-report.pdf`;
      report.save(fileName);
      setDashboardFeedback(`PDF report exported for ${selectedApplication} (${selectedRange}).`);
    } catch (error) {
      console.error("Unable to export PDF report.", error);
      setDashboardFeedback("Unable to export the PDF report. Please try again.");
    }
  }

  if (screen === "dashboard") {
    return (
      <DashboardPage
        activePage={activePage}
        currentUser={currentUser}
        dashboardFeedback={dashboardFeedback}
        favoriteApplications={favoriteApplications}
        firstLogin={firstLogin}
        loginCount={loginCount}
        registeredApplications={registeredApplications}
          metricDefinitions={metricDefinitions}
        approvedApplications={approvedApplications}
        adminApplications={adminApplications}
        metricMappings={metricMappings}
        thresholdMappings={thresholdMappings}
        onApplicationChange={(application) => {
          setSelectedApplication(application);
          setDashboardFeedback("");
        }}
        onDateRangeChange={setSelectedRange}
        onExport={exportReport}
        onNavigate={navigateTo}
        onProfileClick={() => setActivePage("Profile")}
        onRunApplication={(applicationName) => {
          setSelectedApplication(applicationName);
          setDashboardFeedback("");
          setActivePage("Overview");
        }}
        onSearchChange={setSearch}
        onToggleFavorite={toggleFavorite}
        onRegisterApplication={registerApplication}
        onUpdateApplication={updateApplication}
        onRemoveApplication={removeApplication}
        onUpdateAdminApplication={updateAdminApplication}
        onRemoveAdminApplication={removeAdminApplication}
        onUpdateRequestStatus={updateRequestStatus}
        onSaveMetricMapping={saveMetricMapping}
        onRemoveMetricMapping={removeMetricMapping}
        onSaveThresholdMapping={saveThresholdMapping}
        onRemoveThresholdMapping={removeThresholdMapping}
        search={search}
        selectedApplication={selectedApplication}
        selectedRange={selectedRange}
        requestNotifications={requestNotifications}
      />
    );
  }

  if (screen === "forgot-password") {
    return (
      <ForgotPasswordPage
        feedback={feedback}
        feedbackStatus={feedbackStatus}
        onBackToLogin={showLogin}
        onSubmit={handleForgotPasswordSubmit}
      />
    );
  }

  return (
    <LoginPage
      feedback={feedback}
      feedbackStatus={feedbackStatus}
      onForgotPassword={showForgotPassword}
      onSubmit={handleLoginSubmit}
    />
  );
}

export default App;
