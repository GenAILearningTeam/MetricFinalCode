import React from "react";

const paths = {
  overview: <><path d="M4 13h7V4H4z" /><path d="M15 20h5v-9h-5z" /><path d="M15 8h5V4h-5z" /><path d="M4 20h7v-3H4z" /></>,
  compare: <><circle cx="6" cy="6" r="2" /><circle cx="18" cy="18" r="2" /><path d="M8 6h4a4 4 0 014 4v6" /><path d="M16 16l2 2 2-2" /><path d="M16 8l2 2 2-2" /></>,
  registration: <><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></>,
  mapping: <><path d="M4 6h16M4 12h16M4 18h16" /><circle cx="9" cy="6" r="2" /><circle cx="15" cy="12" r="2" /><circle cx="8" cy="18" r="2" /></>,
  dataset: <><ellipse cx="12" cy="5" rx="8" ry="3" /><path d="M4 5v7c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12v7c0 1.7 3.6 3 8 3s8-1.3 8-3v-7" /></>,
  notifications: <><path d="M18 9a6 6 0 00-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
  favourites: <path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z" />,
  profile: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0116 0" /></>,
  logout: <><path d="M10 17l5-5-5-5M15 12H3" /><path d="M12 3h7a2 2 0 012 2v14a2 2 0 01-2 2h-7" /></>,
  search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></>,
  bell: <><path d="M18 9a6 6 0 00-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
  warning: <><path d="M10.3 3.8 2.2 18a2 2 0 001.7 3h16.2a2 2 0 001.7-3L13.7 3.8a2 2 0 00-3.4 0z" /><path d="M12 9v4M12 17h.01" /></>,
  adminOverview: <><path d="M11 4A9 9 0 1 0 20 13h-9V4Z" /><path d="M13 2A9 9 0 0 1 22 11h-9V2Z" /></>,
  adminCompare: <><circle cx="6" cy="5" r="2" /><circle cx="6" cy="19" r="2" /><circle cx="18" cy="7" r="2" /><path d="M6 7v10" /><path d="M18 9v1a4 4 0 0 1-4 4H9.5A3.5 3.5 0 0 0 6 17.5" /></>,
  requestList: <><path fillRule="evenodd" d="M5 3h8l5 5v4.2l-5.8 5.8a2.2 2.2 0 0 0-.5.8l-.6 2.2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm7 1.5V8a1 1 0 0 0 1 1h3.5L12 4.5ZM6 10.5h7.5v1.6H6v-1.6Zm0 3.5h5v1.6H6V14Zm0 3.5h3.5v1.6H6v-1.6Z" /><path d="M21.2 12.8a1.7 1.7 0 0 0-2.4 0l-5.6 5.6-.7 2.8 2.8-.7 5.6-5.6a1.7 1.7 0 0 0 0-2.4Z" /></>,
  users: <><circle cx="12" cy="7" r="3" /><path d="M7.5 19v-1.2a4.5 4.5 0 0 1 9 0V19a1.5 1.5 0 0 1-1.5 1.5H9A1.5 1.5 0 0 1 7.5 19Z" /><circle cx="5.5" cy="9.5" r="2.1" /><path d="M2 18.2v-.7a3.2 3.2 0 0 1 4.6-2.9 5.5 5.5 0 0 0-.6 2.5v1.4c0 .35.07.69.2 1H3.2A1.2 1.2 0 0 1 2 18.2Z" /><circle cx="18.5" cy="9.5" r="2.1" /><path d="M22 18.2v-.7a3.2 3.2 0 0 0-4.6-2.9 5.5 5.5 0 0 1 .6 2.5v1.4c0 .35-.07.69-.2 1h3a1.2 1.2 0 0 0 1.2-1.3Z" /></>,
  adminApplications: <path fillRule="evenodd" d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19ZM11 7.5h2V11h3.5v2H13v3.5h-2V13H7.5v-2H11V7.5Z" />,
  metricManagement: <><rect x="3" y="5.1" width="18" height="1.8" rx="0.9" /><rect x="7.2" y="3" width="2.8" height="6" rx="1" /><rect x="3" y="11.1" width="18" height="1.8" rx="0.9" /><rect x="14.2" y="9" width="2.8" height="6" rx="1" /><rect x="3" y="17.1" width="18" height="1.8" rx="0.9" /><rect x="9" y="15" width="2.8" height="6" rx="1" /></>,
  adminDataset: <><ellipse cx="12" cy="5.5" rx="8" ry="3" /><path d="M4 8.2v3.6c0 1.66 3.58 3 8 3s8-1.34 8-3V8.2c-1.76 1.28-4.74 2-8 2s-6.24-.72-8-2Z" /><path d="M4 14.2v3.6c0 1.66 3.58 3 8 3s8-1.34 8-3v-3.6c-1.76 1.28-4.74 2-8 2s-6.24-.72-8-2Z" /></>,
  adminNotifications: <><path d="M12 2.5a1.5 1.5 0 0 0-1.45 1.13A6.5 6.5 0 0 0 5.5 10v4.3l-1.7 2.2A1 1 0 0 0 4.6 18h14.8a1 1 0 0 0 .8-1.5L18.5 14.3V10a6.5 6.5 0 0 0-5.05-6.37A1.5 1.5 0 0 0 12 2.5Z" /><path d="M9.6 19.2a2.5 2.5 0 0 0 4.8 0H9.6Z" /></>,
  adminFavourites: <path d="M7 3a2 2 0 0 0-2 2v16a.8.8 0 0 0 1.24.67L12 17.7l5.76 3.97A.8.8 0 0 0 19 21V5a2 2 0 0 0-2-2H7Z" />,
  adminProfile: <path fillRule="evenodd" d="M10.32 3.16a1.7 1.7 0 0 1 3.36 0l.22 1.25a7.4 7.4 0 0 1 1.66.69l1.05-.72a1.7 1.7 0 0 1 2.38 2.38l-.72 1.05c.29.52.52 1.08.69 1.66l1.25.22a1.7 1.7 0 0 1 0 3.36l-1.25.22a7.4 7.4 0 0 1-.69 1.66l.72 1.05a1.7 1.7 0 0 1-2.38 2.38l-1.05-.72a7.4 7.4 0 0 1-1.66.69l-.22 1.25a1.7 1.7 0 0 1-3.36 0l-.22-1.25a7.4 7.4 0 0 1-1.66-.69l-1.05.72a1.7 1.7 0 0 1-2.38-2.38l.72-1.05a7.4 7.4 0 0 1-.69-1.66l-1.25-.22a1.7 1.7 0 0 1 0-3.36l1.25-.22c.17-.58.4-1.14.69-1.66l-.72-1.05A1.7 1.7 0 0 1 7.39 4.38l1.05.72c.52-.29 1.08-.52 1.66-.69l.22-1.25ZM12 8.75a3.25 3.25 0 1 0 0 6.5 3.25 3.25 0 0 0 0-6.5Z" />,
  adminLogout: <><path d="M9 20H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h4" /><path d="M16 16l4-4-4-4" /><path d="M20 12H9" /></>,
};

const filledIcons = new Set([
  "adminOverview",
  "requestList",
  "users",
  "adminApplications",
  "metricManagement",
  "adminDataset",
  "adminNotifications",
  "adminFavourites",
  "adminProfile",
]);

export default function NavigationIcon({ name }) {
  const isFilled = filledIcons.has(name);
  return (
    <svg
      aria-hidden="true"
      className={`icon icon-${name}`}
      viewBox="0 0 24 24"
      fill={isFilled ? "currentColor" : "none"}
      stroke={isFilled ? "none" : "currentColor"}
      strokeWidth={name === "adminCompare" || name === "adminLogout" ? "2" : "1.8"}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}
