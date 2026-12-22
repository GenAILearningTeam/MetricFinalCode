import React from "react";
import { navigationItemsByRole } from "../config/demoUsers.js";
import NavigationIcon from "./NavigationIcon.jsx";

export default function Sidebar({ activePage, onNavigate, userRole }) {
  const navigationItems = navigationItemsByRole[userRole] || navigationItemsByRole.Developer;

  return (
    <aside className="sidebar">
      <div className="dashboard-brand">
        <img className="dashboard-logo" src="/bob-logo.png" alt="Bank of Baroda" />
        <h1>Responsible AI<br />Model Evaluator</h1>
      </div>
      <nav aria-label="Main navigation" className="sidebar-navigation">
        {navigationItems.map(({ label, icon }) => (
          <button
            aria-current={activePage === label ? "page" : undefined}
            className={`nav-item${activePage === label ? " is-active" : ""}${label === "Logout" ? " logout-item" : ""}`}
            key={label}
            onClick={() => onNavigate(label)}
            type="button"
          >
            <NavigationIcon name={icon} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
      <div className="sidebar-footer">
        <span>Version 2.4.0 (Prod)</span>
        <span className="online-status"><i />Online</span>
      </div>
    </aside>
  );
}
