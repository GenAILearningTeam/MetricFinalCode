import React, { useCallback, useEffect, useRef, useState } from "react";
import applicationMetrics from "../data/applicationMetrics.json";
import NavigationIcon from "../components/NavigationIcon.jsx";
import Sidebar from "../components/Sidebar.jsx";
import Topbar from "../components/Topbar.jsx";
import {
  fetchApplicationFavorites,
  saveApplicationFavorites,
} from "../services/favoritesService.js";
import OverviewPage from "./OverviewPage.jsx";
import AppRegistrationPage from "./AppRegistrationPage.jsx";
import MetricMappingPage from "./MetricMappingPage.jsx";
import MetricDetailsPage from "./MetricDetailsPage.jsx";
import DatasetPage from "./DatasetPage.jsx";
import FavouritesPage from "./FavouritesPage.jsx";
import ProfilePage from "./ProfilePage.jsx";
import NotificationsPage from "./NotificationsPage.jsx";
import VersionComparePage from "./VersionComparePage.jsx";
import UserManagementPage from "./UserManagementPage.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import RequestListPage from "./RequestListPage.jsx";
import MetricManagementPage from "./MetricManagementPage.jsx";
import AdminOverviewPage from "./AdminOverviewPage.jsx";
import { applications as defaultApplications } from "../config/demoUsers.js";

export default function DashboardPage({
  activePage,
  currentUser,
  firstLogin,
  favoriteApplications,
  loginCount,
  registeredApplications,
  metricDefinitions,
  approvedApplications,
  adminApplications,
  metricMappings,
  search,
  selectedApplication,
  selectedRange,
  dashboardFeedback,
  onNavigate,
  onProfileClick,
  onRunApplication,
  onSearchChange,
  onApplicationChange,
  onDateRangeChange,
  onToggleFavorite,
  onExport,
  onRegisterApplication,
  onUpdateApplication,
  onRemoveApplication,
  onUpdateAdminApplication,
  onRemoveAdminApplication,
  onUpdateRequestStatus,
  onSaveMetricMapping,
  onRemoveMetricMapping,
  onAddMetric,
  onUpdateMetric,
  onDeleteMetric,
  requestNotifications,
}) {
  const headingRef = useRef(null);
  const [selectedMetricCategory, setSelectedMetricCategory] = useState(null);
  const [adminEvaluationApplication, setAdminEvaluationApplication] = useState(null);
  const userRole = currentUser?.designation;
  const isDeveloper = userRole === "Developer";
  const isAdmin = userRole === "Admin";
  const isOverviewDashboard =
    activePage === "Overview" && (isAdmin || (isDeveloper && currentUser?.username === "Developer2"));
  const isAdminSummaryDashboard = isAdmin && activePage === "Overview" && !adminEvaluationApplication;
  const isFavouritesPage = activePage === "Favourites";
  const isDatasetPage = activePage === "Dataset";
  const isNotificationsPage = activePage === "Notifications";
  const isRequestListPage = activePage === "Request List" && isAdmin;
  const isVersionComparePage = activePage === "Version Compare";
  const evaluationApplication = adminEvaluationApplication || selectedApplication;
  const selectedMetrics = applicationMetrics[evaluationApplication];
  const summaryApplications = [
    ...Object.entries(applicationMetrics)
      .filter(([name]) => !adminApplications.some((application) => application.name.toLocaleLowerCase() === name.toLocaleLowerCase()))
      .map(([name, metrics]) => ({
        id: `platform-${name}`,
        name,
        status: "Approved",
        registeredBy: "Platform",
        score: metrics.overallScore,
      })),
    ...adminApplications
      .filter((application) => application.status === "Approved")
      .map((application) => ({
        ...application,
        score: applicationMetrics[application.name]?.overallScore,
      })),
  ];
  const overviewApplications = [...new Set([
    ...defaultApplications,
    ...approvedApplications.map((application) => application.name),
    ...(isAdmin
      ? adminApplications
          .filter((application) => application.status === "Approved")
          .map((application) => application.name)
      : []),
    ])];
  const username = currentUser?.username;

  const [favoriteApps, setFavoriteApps] = useState([]);
  const [favoritesLoading, setFavoritesLoading] = useState(true);
  const [favoritesError, setFavoritesError] = useState("");
  const [selectedDatasetForCompare, setSelectedDatasetForCompare] = useState(null);
  const [isLogoutConfirmationOpen, setIsLogoutConfirmationOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadFavorites() {
      setFavoritesLoading(true);
      setFavoritesError("");
      try {
        const data = await fetchApplicationFavorites(username);
        if (!cancelled) {
          setFavoriteApps(Array.isArray(data?.applications) ? data.applications : []);
        }
      } catch {
        if (!cancelled) {
          setFavoritesError("Unable to load application metrics. Please try again.");
        }
      } finally {
        if (!cancelled) {
          setFavoritesLoading(false);
        }
      }
    }

    loadFavorites();
    return () => {
      cancelled = true;
    };
  }, [username]);

  const handleSaveFavoriteMetrics = useCallback(
    async (applicationId, favoriteMetricIds) => {
      await saveApplicationFavorites(username, applicationId, favoriteMetricIds);
      const persistedSet = new Set(favoriteMetricIds);
      setFavoriteApps((previous) =>
        previous.map((item) =>
          item.id !== applicationId
            ? item
            : {
                ...item,
                categories: item.categories.map((category) => ({
                  ...category,
                  metrics: category.metrics.map((metric) => ({
                    ...metric,
                    isFavorite: persistedSet.has(metric.id),
                  })),
                })),
              },
        ),
      );
    },
    [username],
  );

  const selectedFavoriteApp = favoriteApps.find((item) => item.name === selectedApplication) || null;

  useEffect(() => {
    if (activePage !== "Overview" || firstLogin) setSelectedMetricCategory(null);
    if (!isOverviewDashboard && !isDatasetPage) headingRef.current?.focus();
  }, [activePage, firstLogin, isOverviewDashboard, isDatasetPage]);

  function handleForwardToVersionCompare(dataset) {
    setSelectedDatasetForCompare(dataset);
    onNavigate("Version Compare");
  }

  function handleNavigation(label) {
    if (label === "Logout") {
      setIsLogoutConfirmationOpen(true);
      return;
    }
    if (isAdmin) {
      setAdminEvaluationApplication(null);
      setSelectedMetricCategory(null);
    }
    onNavigate(label);
  }

  function runAdminEvaluation(application) {
    setAdminEvaluationApplication(application.name);
    setSelectedMetricCategory(null);
    onApplicationChange(application.name);
  }

  return (
    <main className="dashboard-shell">
      <Sidebar activePage={activePage} onNavigate={handleNavigation} userRole={userRole} />
      <section className="dashboard-content">
        <Topbar
          currentUser={currentUser}
          onNavigate={onNavigate}
          onProfileClick={onProfileClick}
          onSearchChange={onSearchChange}
          requestNotifications={requestNotifications}
          search={search}
        />
        <div
          className={`dashboard-main${isOverviewDashboard ? " overview-main" : ""}${isFavouritesPage ? " favourites-main" : ""}${isDatasetPage ? " dataset-main" : ""}${isNotificationsPage ? " notifications-main" : ""}${isVersionComparePage ? " version-compare-main" : ""}`}
        >
          {!isOverviewDashboard && !isDatasetPage && !isNotificationsPage && !isVersionComparePage && !isRequestListPage && activePage !== "App Registration" && activePage !== "Metric Mapping" && activePage !== "Applications" && activePage !== "Metric Management" && (
            <h2 className={isFavouritesPage ? "visually-hidden" : undefined} ref={headingRef} tabIndex={-1}>
              {activePage === "Overview"
                ? "Dashboard"
                : activePage === "Profile"
                  ? "Profile & Access Control"
                  : activePage}
            </h2>
          )}
          {activePage === "Overview" && firstLogin ? (
            <section className="mapping-required" aria-labelledby="mapping-heading">
              <NavigationIcon name="warning" />
              <h3 id="mapping-heading">Data Mapping Required</h3>
              <p>
                You have to add application and mapped metrics for application.
                <br />Please map data and run evaluation.
              </p>
              <button className="registration-cta" onClick={() => onNavigate("App Registration")} type="button">
                <NavigationIcon name="registration" />
                Go to App Registration
              </button>
            </section>
          ) : isAdminSummaryDashboard ? (
            <AdminOverviewPage
              applications={summaryApplications}
              onRunEvaluation={runAdminEvaluation}
              search={search}
            />
          ) : isOverviewDashboard && selectedMetricCategory ? (
            <MetricDetailsPage
              application={evaluationApplication}
              category={selectedMetricCategory}
              evaluatedCases={selectedMetrics.evaluatedCases}
              metrics={selectedMetricCategory === "Safety Metrics"
                ? selectedMetrics.safetyMetrics
                : selectedMetricCategory === "Quality Metrics"
                  ? selectedMetrics.qualityMetrics
                  : selectedMetricCategory === "Standard NLP Metrics"
                    ? selectedMetrics.nlpMetrics
                    : selectedMetrics.businessMetrics}
              onBack={() => setSelectedMetricCategory(null)}
            />
          ) : isOverviewDashboard ? (
            <OverviewPage
              application={evaluationApplication}
              dateRange={selectedRange}
              favoriteApp={selectedFavoriteApp}
              favoriteApplications={favoriteApplications}
              favoritesError={favoritesError}
              favoritesLoading={favoritesLoading}
              feedback={dashboardFeedback}
              metrics={selectedMetrics}
              availableApplications={isAdmin ? summaryApplications.map((application) => application.name) : overviewApplications}
              onApplicationChange={(application) => {
                if (isAdmin) setAdminEvaluationApplication(application);
                onApplicationChange(application);
              }}
              onDateRangeChange={onDateRangeChange}
              onMetricDetails={setSelectedMetricCategory}
              onExport={onExport}
              onSaveFavoriteMetrics={handleSaveFavoriteMetrics}
              onToggleFavorite={onToggleFavorite}
              onBackToAdminDashboard={isAdmin ? () => setAdminEvaluationApplication(null) : undefined}
            />
          ) : activePage === "Profile" ? (
            <ProfilePage
              currentUser={currentUser}
              loginCount={loginCount}
              approvedApplications={approvedApplications}
              onRunApplication={onRunApplication}
            />
          ) : activePage === "Users" && isAdmin ? (
            <UserManagementPage />
          ) : activePage === "Applications" && isAdmin ? (
            <AppRegistrationPage
              applications={adminApplications}
              isAdmin
              metricDefinitions={metricDefinitions}
              onUpdateAdmin={onUpdateAdminApplication}
              onRemoveAdmin={onRemoveAdminApplication}
            />
          ) : activePage === "App Registration" ? (
            <AppRegistrationPage
              applications={registeredApplications}
              metricDefinitions={metricDefinitions}
              onRegister={onRegisterApplication}
              onUpdate={onUpdateApplication}
              onRemove={onRemoveApplication}
            />
          ) : activePage === "Metric Mapping" ? (
            <MetricMappingPage
              applications={registeredApplications}
              metricDefinitions={metricDefinitions}
              mappings={metricMappings}
              onSaveMapping={onSaveMetricMapping}
              onRemoveMapping={onRemoveMetricMapping}
            />
          ) : activePage === "Metric Management" && isAdmin ? (
            <MetricManagementPage
              metrics={metricDefinitions}
              onAddMetric={onAddMetric}
              onUpdateMetric={onUpdateMetric}
              onDeleteMetric={onDeleteMetric}
            />
          ) : isDatasetPage ? (
            <DatasetPage
              applications={registeredApplications}
              onForwardToVersionCompare={handleForwardToVersionCompare}
            />
          ) : isVersionComparePage ? (
            <VersionComparePage
              applications={registeredApplications}
              headingRef={headingRef}
              initialDataset={selectedDatasetForCompare}
            />
          ) : isFavouritesPage ? (
            <FavouritesPage
              applications={favoriteApps}
              isLoading={favoritesLoading}
              loadError={favoritesError}
              onSaveApplicationFavorites={handleSaveFavoriteMetrics}
              search={search}
            />
          ) : isNotificationsPage ? (
            <NotificationsPage
              currentUser={currentUser}
              headingRef={headingRef}
              requestNotifications={requestNotifications}
              search={search}
            />
          ) : isRequestListPage ? (
            <RequestListPage
              applications={adminApplications}
              headingRef={headingRef}
              onUpdateRequestStatus={onUpdateRequestStatus}
            />
          ) : (
            <section className="dashboard-panel section-panel">
              <h3>{activePage}</h3>
              <p>{activePage === "Version Compare"
                ? selectedDatasetForCompare
                  ? `Compare evaluation results across model versions for ${selectedDatasetForCompare.fileName} (${selectedDatasetForCompare.application}).`
                  : "Compare evaluation results across model versions."
                : activePage === "Request List"
                  ? "Review and manage pending application and access requests."
                  : activePage === "Users"
                    ? "Manage platform users, roles, and access permissions."
                    : activePage === "Applications"
                      ? "Manage monitored AI applications and evaluation status."
                      : activePage === "Metric Management"
                        ? "Configure and manage evaluation metrics and thresholds."
                        : activePage === "Notifications"
                          ? "You are all caught up."
                          : "Your evaluation overview will appear here."}</p>
            </section>
          )}
        </div>
      </section>
      {isLogoutConfirmationOpen && (
        <ConfirmDialog
          cancelLabel="No"
          centered
          confirmLabel="Yes"
          description="You will be signed out of your account."
          onCancel={() => setIsLogoutConfirmationOpen(false)}
          onConfirm={() => onNavigate("Logout")}
          title="Are you sure you want to logout?"
        />
      )}
    </main>
  );
}
