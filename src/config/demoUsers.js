export const demoUsers = {
  Developer1: {
    password: "Dev@@123",
    name: "John Sinha",
    designation: "Developer"
  },
  Developer2: {
    password: "Dev@1234",
    name: "Sreesha Dev",
    designation: "Developer"
  },
  Admin1: {
    password: "Admin@123",
    name: "Rohit patil",
    designation: "Admin"
  },
};

export const storageKeys = {
  loginCount: "rai-model-evaluator-login-count",
  favorites: "rai-model-evaluator-favorites",
};

export const applications = ["ADITI", "Credit Risk Model", "Customer Support Model"];
export const dateRanges = ["Last 7 days", "Last 30 days", "Last 60 days", "Last 90 days"];

export const navigationItemsByRole = {
  Developer: [
    { label: "Overview", icon: "overview" },
    { label: "Version Compare", icon: "compare" },
    { label: "App Registration", icon: "registration" },
    { label: "Metric Mapping", icon: "mapping" },
    { label: "Dataset", icon: "dataset" },
    { label: "Notifications", icon: "notifications" },
    { label: "Favourites", icon: "favourites" },
    { label: "Profile", icon: "profile" },
    { label: "Logout", icon: "logout" },
  ],
  Admin: [
    { label: "Overview", icon: "adminOverview" },
    { label: "Version Compare", icon: "adminCompare" },
    { label: "Request List", icon: "requestList" },
    { label: "Users", icon: "users" },
    { label: "Applications", icon: "adminApplications" },
    { label: "Metric Management", icon: "metricManagement" },
    { label: "Dataset", icon: "adminDataset" },
    { label: "Notifications", icon: "adminNotifications" },
    { label: "Favourites", icon: "adminFavourites" },
    { label: "Profile", icon: "adminProfile" },
    { label: "Logout", icon: "adminLogout" },
  ],
};

export const navigationItems = navigationItemsByRole.Developer;
