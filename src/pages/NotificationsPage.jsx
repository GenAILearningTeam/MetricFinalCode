import React, { useMemo, useState } from "react";
import notificationsData from "../data/notifications.json";
import NavigationIcon from "../components/NavigationIcon.jsx";
import styles from "./NotificationsPage.module.css";

const filters = [
  { id: "all", label: "All Alerts" },
  { id: "critical", label: "Critical" },
  { id: "warning", label: "Warnings" },
  { id: "info", label: "Info" },
];

export default function NotificationsPage({ headingRef, search = "" }) {
  const [activeFilter, setActiveFilter] = useState("all");
  const [expandedIds, setExpandedIds] = useState(() => new Set(["pii-breach-prompt-injection"]));
  const notifications = notificationsData.notifications;
  const counts = useMemo(
    () => ({
      all: notifications.length,
      critical: notifications.filter((item) => item.severity === "critical").length,
      warning: notifications.filter((item) => item.severity === "warning").length,
      info: notifications.filter((item) => item.severity === "info").length,
    }),
    [notifications],
  );
  const visibleNotifications = useMemo(() => {
    const query = search.trim().toLowerCase();
    return notifications.filter((item) => {
      const matchesFilter = activeFilter === "all" || item.severity === activeFilter;
      const searchableText = [
        item.title,
        item.description,
        ...item.metadata.map(({ label, value }) => `${label} ${value}`),
      ].join(" ").toLowerCase();
      return matchesFilter && (!query || searchableText.includes(query));
    });
  }, [activeFilter, notifications, search]);

  function toggleExpanded(id) {
    setExpandedIds((previous) => {
      return previous.has(id) ? new Set() : new Set([id]);
    });
  }

  return (
    <section aria-label="Notification and alert logs" className={styles.page}>
      <header className={styles.header}>
        <h2 ref={headingRef} tabIndex={-1}>Notification &amp; alert Logs</h2>
      </header>

      <div aria-label="Filter notifications" className={styles.filters} role="group">
        {filters.map((filter) => (
          <button
            aria-pressed={activeFilter === filter.id}
            className={`${styles.filter} ${styles[`filter${filter.id}`]}${activeFilter === filter.id ? ` ${styles.active}` : ""}`}
            key={filter.id}
            onClick={() => setActiveFilter(filter.id)}
            type="button"
          >
            {filter.id !== "all" && <span aria-hidden="true" className={styles.filterDot} />}
            {filter.label} ({counts[filter.id]})
          </button>
        ))}
      </div>

      <div className={styles.list}>
        {visibleNotifications.map((notification) => {
          const isExpanded = expandedIds.has(notification.id);
          return (
            <article
              className={`${styles.card} ${styles[notification.severity]}`}
              key={notification.id}
            >
              <button
                aria-controls={`notification-details-${notification.id}`}
                aria-expanded={isExpanded}
                className={styles.cardHeader}
                onClick={() => toggleExpanded(notification.id)}
                type="button"
              >
                <span aria-hidden="true" className={styles.severityIcon}>
                  <NavigationIcon name="warning" />
                </span>
                <span className={styles.summary}>
                  <strong className={styles.title}>{notification.title}</strong>
                  <span className={styles.metadata}>
                    {notification.metadata.map((item, index) => (
                      <React.Fragment key={item.label}>
                        {index > 0 && <span aria-hidden="true" className={styles.separator}>•</span>}
                        <span><span className={styles.metadataLabel}>{item.label}:</span> {item.value}</span>
                      </React.Fragment>
                    ))}
                  </span>
                </span>
                <span className={styles.time}>{notification.timeAgo}</span>
                <span aria-hidden="true" className={`${styles.chevron}${isExpanded ? ` ${styles.chevronExpanded}` : ""}`} />
              </button>
              {isExpanded && (
                <div className={styles.details} id={`notification-details-${notification.id}`}>
                  <h3>{notification.detailsHeading}</h3>
                  <p>{notification.description}</p>
                  {notification.impact && <p className={styles.impact}>{notification.impact}</p>}
                </div>
              )}
            </article>
          );
        })}
        {visibleNotifications.length === 0 && (
          <p className={styles.emptyState}>
            {search.trim()
              ? "No notifications match your search."
              : `No ${activeFilter === "all" ? "" : `${activeFilter} `}notifications to show.`}
          </p>
        )}
      </div>
    </section>
  );
}
