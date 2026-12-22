import React from "react";

export default function MetricCard({ title, children, labelledBy, onDetails }) {
  return (
    <section className="metric-card" aria-labelledby={labelledBy}>
      <div className="metric-card-heading">
        <h4 id={labelledBy}>{title}</h4>
        <button className="details-button" onClick={onDetails} type="button">
          Details <span aria-hidden="true">›</span>
        </button>
      </div>
      {children}
    </section>
  );
}
