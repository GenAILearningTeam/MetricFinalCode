import React, { useEffect, useRef, useState } from "react";
import AuthLayout from "../components/AuthLayout.jsx";
import EyeIcon from "../components/EyeIcon.jsx";

export default function LoginPage({ feedback, feedbackStatus, onSubmit, onForgotPassword }) {
  const [passwordVisible, setPasswordVisible] = useState(false);
  const headingRef = useRef(null);

  useEffect(() => {
    const focusTimer = window.setTimeout(() => headingRef.current?.focus(), 0);
    return () => window.clearTimeout(focusTimer);
  }, []);

  function validateUsernameLength(event) {
    const input = event.currentTarget;
    input.setCustomValidity(
      input.value.length > 30
        ? "Username must be no more than 30 characters."
        : "",
    );
  }

  return (
    <AuthLayout label="Sign in">
      <form autoComplete="off" className="login-form" onSubmit={onSubmit}>
        <h2 className="visually-hidden" ref={headingRef} tabIndex={-1}>Sign in</h2>
        <div className="field">
          <label htmlFor="username">Username</label>
          <input
            autoComplete="off"
            id="username"
            minLength={6}
            name="username"
            placeholder="Enter username"
            pattern="[A-Za-z0-9]+"
            required
            title="Use 6 to 30 letters or numbers only. Spaces and symbols are not allowed."
            aria-describedby="username-hint"
            onInput={validateUsernameLength}
          />
          <p className="field-hint" id="username-hint">
            Use 6–30 letters or numbers; no spaces or symbols.
          </p>
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <div className="password-input">
            <input
              autoComplete="off"
              id="password"
              minLength={8}
              name="password"
              placeholder="Enter password"
              required
              type={passwordVisible ? "text" : "password"}
              aria-describedby="password-hint"
            />
            <button
              aria-label={passwordVisible ? "Hide password" : "Show password"}
              aria-pressed={passwordVisible}
              className="visibility-button"
              onClick={() => setPasswordVisible((visible) => !visible)}
              type="button"
            >
              <EyeIcon visible={passwordVisible} />
            </button>
          </div>
          <p className="field-hint" id="password-hint">
            At least 8 characters. Longer passwords are supported.
          </p>
        </div>
        <div className="form-actions">
          <button className="forgot-button" onClick={onForgotPassword} type="button">
            Forgot Password?
          </button>
          <button className="sign-in-button" type="submit">Sign In</button>
        </div>
        <p aria-live="polite" className="feedback" data-status={feedbackStatus}>
          {feedback}
        </p>
      </form>
    </AuthLayout>
  );
}
