import React from "react";

export default function EyeIcon({ visible }) {
  return visible ? (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 3l18 18" />
      <path d="M10.6 10.7a2 2 0 002.7 2.7" />
      <path d="M9.9 5.2A10.7 10.7 0 0112 5c5.2 0 8.8 4.5 9.7 6-.4.7-1.6 2.2-3.4 3.5" />
      <path d="M6.2 6.2C4.1 7.5 2.7 9.3 2.3 11c.8 1.5 4.4 6 9.7 6 1 0 1.9-.2 2.8-.5" />
    </svg>
  ) : (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2.3 12s3.5-6 9.7-6 9.7 6 9.7 6-3.5 6-9.7 6-9.7-6-9.7-6z" />
      <circle cx="12" cy="12" r="2.7" />
    </svg>
  );
}
