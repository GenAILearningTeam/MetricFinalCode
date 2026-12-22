import React from "react";

export default function AuthLayout({ label, children }) {
  return (
    <main className="page">
      <section className="login-card" aria-label={label}>
        <div className="brand-panel">
          <img className="bank-logo" src="/bob-logo.png" alt="Bank of Baroda" />
          <h1>
            <span>RESPONSIBLE AI</span>
            <span>MODEL EVALUATOR</span>
          </h1>
        </div>
        <div className="form-panel">{children}</div>
      </section>
    </main>
  );
}
