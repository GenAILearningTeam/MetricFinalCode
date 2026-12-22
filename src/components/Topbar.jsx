import React from "react";
import NavigationIcon from "./NavigationIcon.jsx";

export default function Topbar({ currentUser, search, onSearchChange, onProfileClick }) {
  return (
    <header className="topbar">
    { /*<label className="search-box">
        <NavigationIcon name="search" />
        <input
          aria-label="Search evaluations, models, and metrics"
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search evaluations, models, metrics..."
          value={search}
        />
      </label>*/}
      <div className="topbar-actions">
        <button aria-label="Notifications" className="notification-button" type="button">
          <NavigationIcon name="bell" />
          <span className="notification-dot" />
        </button>
        <button className="user-summary" onClick={onProfileClick} type="button">
          <span className="avatar">{currentUser?.name === "John Sinha" ? "JS" : "AD"}</span>
          <span className="user-details">
            <strong>{currentUser?.name}</strong>
            <small>{currentUser?.designation}</small>
          </span>
        </button>
      </div>
    </header>
  );
}
