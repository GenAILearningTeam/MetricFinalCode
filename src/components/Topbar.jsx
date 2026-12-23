import React, { useEffect, useRef, useState } from "react";
import NavigationIcon from "./NavigationIcon.jsx";
import notificationsData from "../data/notifications.json";

export default function Topbar({ currentUser, search, onSearchChange, onProfileClick, onNavigate, requestNotifications = [] }) {
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const notificationRef = useRef(null);
  const relevantRequestNotifications = requestNotifications.filter((notification) =>
    currentUser?.designation === "Admin"
      ? notification.audience === "admin"
      : notification.audience === currentUser?.username,
  );
  const recentNotifications = [...relevantRequestNotifications, ...notificationsData.notifications].slice(0, 3);

  useEffect(() => {
    function handlePointerDown(event) {
      if (!notificationRef.current?.contains(event.target)) setIsNotificationsOpen(false);
    }
    function handleKeyDown(event) {
      if (event.key === "Escape") setIsNotificationsOpen(false);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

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
        <div className="notification-menu" ref={notificationRef}>
          <button
            aria-controls="recent-notifications"
            aria-expanded={isNotificationsOpen}
            aria-label="Notifications"
            className="notification-button"
            onClick={() => setIsNotificationsOpen((open) => !open)}
            type="button"
          >
            <NavigationIcon name="bell" />
            <span className="notification-dot" />
          </button>
          {isNotificationsOpen && (
            <section aria-label="Recent notifications" className="notification-panel" id="recent-notifications">
              <header className="notification-panel-header">
                <h2>Notifications</h2>
                <span>{recentNotifications.length} recent</span>
              </header>
              <div className="notification-preview-list">
                {recentNotifications.map((notification) => (
                  <button
                    className="notification-preview"
                    key={notification.id}
                    onClick={() => { setIsNotificationsOpen(false); onNavigate("Notifications"); }}
                    type="button"
                  >
                    <span className={`notification-preview-marker is-${notification.severity}`} />
                    <span className="notification-preview-copy">
                      <strong>{notification.title}</strong>
                      <span>{notification.description}</span>
                    </span>
                    <time>{notification.timeAgo}</time>
                  </button>
                ))}
                {recentNotifications.length === 0 && <p className="notification-empty">You are all caught up.</p>}
              </div>
              <button
                className="notification-view-all"
                onClick={() => { setIsNotificationsOpen(false); onNavigate("Notifications"); }}
                type="button"
              >
                View all notifications
              </button>
            </section>
          )}
        </div>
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
