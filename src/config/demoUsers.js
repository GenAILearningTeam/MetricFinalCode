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

export const DEFAULT_REGISTERED_USER_PASSWORD = "defaultpwd@123";
const registeredUserNames = new Set();

export function syncRegisteredDemoUsers(users) {
  for (const username of registeredUserNames) {
    delete demoUsers[username];
  }
  registeredUserNames.clear();

  let savedUsers = users;
  if (!Array.isArray(savedUsers)) {
    try {
      savedUsers = JSON.parse(localStorage.getItem(storageKeys.registeredUsers) || "[]");
    } catch {
      savedUsers = [];
    }
  }

  if (!Array.isArray(savedUsers)) return;
  for (const user of savedUsers) {
    if (!user?.username || !user?.name || !user?.role || demoUsers[user.username]) continue;
    demoUsers[user.username] = {
      password: DEFAULT_REGISTERED_USER_PASSWORD,
      name: user.name,
      designation: user.role,
      email: user.email,
      employeeId: user.employeeId,
      branch: user.branch,
    };
    registeredUserNames.add(user.username);
  }
}

export const storageKeys = {
  loginCount: "rai-model-evaluator-login-count",
  favorites: "rai-model-evaluator-favorites",
  passwords: "rai-model-evaluator-passwords",
  registeredUsers: "rai-model-evaluator-admin-users",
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
