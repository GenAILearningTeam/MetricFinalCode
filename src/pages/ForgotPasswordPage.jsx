import React, { useEffect, useRef } from "react";
import AuthLayout from "../components/AuthLayout.jsx";

export default function ForgotPasswordPage({ feedback, feedbackStatus, onSubmit, onBackToLogin }) {
  const headingRef = useRef(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <AuthLayout label="Forgot password">
      <form className="login-form forgot-form" autoComplete="off" noValidate onSubmit={onSubmit}>
        <div className="forgot-heading">
          <h2 ref={headingRef} tabIndex={-1}>Forgot password?</h2>
          <p>Enter your registered email address to receive a password reset link.</p>
        </div>
        <div className="field">
          <label htmlFor="email">Email address</label>
          <input
            autoComplete="off"
            id="email"
            name="resetEmail"
            placeholder="Enter your registered email"
            required
            type="email"
          />
        </div>
        <div className="forgot-form-actions">
          <button className="sign-in-button" type="submit">Send Reset Link</button>
          <button className="back-to-login" onClick={onBackToLogin} type="button">
            Back to Sign In
          </button>
        </div>
        <p aria-live="polite" className="feedback" data-status={feedbackStatus}>
          {feedback}
        </p>
      </form>
    </AuthLayout>
  );
}
