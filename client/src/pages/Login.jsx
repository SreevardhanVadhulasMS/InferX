// React hook → used to store and update component state (form data, loading, error)
import { useState } from "react";

// Link → for client-side navigation without page reload
// useNavigate → for programmatic navigation after login success
import { Link, useNavigate } from "react-router-dom";

// axios → used to make HTTP requests to backend API
import axios from "axios";

// CSS for styling this page
import "./Login.css";

/*
  =========================
  PAGE RESPONSIBILITY
  =========================
  This page is responsible for:

  1️⃣ Rendering the Login UI
     - Email/password login form
     - Google OAuth login button
     - Navigation links

  2️⃣ Handling user input (controlled form)

  3️⃣ Calling backend authentication API

  4️⃣ Storing authentication data (token + user) in localStorage

  5️⃣ Redirecting user to the main app after successful login
*/

export default function Login() {

  // Used to redirect user after successful login
  const navigate = useNavigate();

  // Stores form input values
  const [form, setForm] = useState({ email: "", password: "" });

  // Stores error message to show in UI
  const [error, setError] = useState("");

  // Tracks loading state while API call is happening
  const [loading, setLoading] = useState(false);

  /*
    =========================
    INPUT HANDLER
    =========================
    Runs whenever user types in email/password.

    Concept:
    - Controlled component → input value comes from React state
    - We update only the field that changed
  */
  const handleChange = (e) => {
    setForm((f) => ({
      ...f,                 // keep existing values
      [e.target.name]: e.target.value // update changed field
    }));

    // Clear error when user starts typing again
    setError("");
  };

  /*
    =========================
    FORM SUBMIT HANDLER
    =========================
    Flow:

    1️⃣ Prevent default form reload
    2️⃣ Validate fields
    3️⃣ Call backend login API
    4️⃣ Store token + user in localStorage
    5️⃣ Navigate to /app
    6️⃣ Handle errors
  */
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Frontend validation
    if (!form.email || !form.password) {
      setError("Both fields are required.");
      return;
    }

    setLoading(true);

    try {
      // API call to backend
      const { data } = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/auth/login`,
        form
      );

      /*
        data contains:
        {
          token: JWT,
          user: userObject
        }
      */

      // Persist login session
      localStorage.setItem("inferx_token", data.token);
      localStorage.setItem("inferx_user", JSON.stringify(data.user));

      // Redirect to protected app area
      navigate("/app");

    } catch (err) {

      // Show backend error if available
      setError(
        err.response?.data?.message || "Invalid email or password."
      );

    } finally {
      setLoading(false);
    }
  };

  /*
    =========================
    GOOGLE LOGIN
    =========================
    Concept:
    - This is NOT an axios call.
    - We redirect the browser to backend OAuth route.
    - Backend handles:
        → Google authentication
        → token generation
        → redirect back to frontend
  */
  const handleGoogle = () => {
    window.location.href =
      `${import.meta.env.VITE_API_URL}/api/auth/google`;
  };

  /*
    =========================
    UI SECTION
    =========================
  */
  return (
    <div className="auth-page">

      {/* Decorative animated background */}
      <div className="auth-bg" aria-hidden="true">
        <div className="auth-orb auth-orb-1" />
        <div className="auth-orb auth-orb-2" />
        <div className="auth-grid" />
        <div className="auth-noise" />
      </div>

      {/* Navigate back to landing page */}
      <Link to="/" className="auth-back">
        ← InferX
      </Link>

      {/* Login card container */}
      <div className="auth-card">
        <div className="auth-card-inner">

          {/* Header section */}
          <div className="auth-header">
            <div className="auth-logo">InferX</div>
            <h1 className="auth-title">Welcome back</h1>
            <p className="auth-sub">
              Sign in to continue to your workspace
            </p>
          </div>

          {/* Google OAuth button */}
          <button className="google-btn" onClick={handleGoogle}>
            {/* Google SVG icon */}
            <svg className="google-icon" viewBox="0 0 24 24">
              ...
            </svg>
            Continue with Google
          </button>

          {/* Divider between Google login and email login */}
          <div className="auth-divider">
            <span className="auth-divider-line" />
            <span className="auth-divider-text">
              or sign in with email
            </span>
            <span className="auth-divider-line" />
          </div>

          {/* Email/password form */}
          <form
            className="auth-form"
            onSubmit={handleSubmit}
            noValidate
          >

            {/* EMAIL FIELD */}
            <div className="field">
              <label className="field-label" htmlFor="email">
                Email
              </label>

              <input
                className="field-input"
                id="email"
                name="email"
                type="email"
                placeholder="you@example.com"
                value={form.email}      // controlled input
                onChange={handleChange}
                autoComplete="email"
              />
            </div>

            {/* PASSWORD FIELD */}
            <div className="field">

              <div className="field-label-row">
                <label
                  className="field-label"
                  htmlFor="password"
                >
                  Password
                </label>

                {/* Future feature → forgot password */}
                <a href="#" className="field-forgot">
                  Forgot password?
                </a>
              </div>

              <input
                className="field-input"
                id="password"
                name="password"
                type="password"
                placeholder="••••••••"
                value={form.password}
                onChange={handleChange}
                autoComplete="current-password"
              />
            </div>

            {/* ERROR DISPLAY */}
            {error && (
              <div className="auth-error">{error}</div>
            )}

            {/* SUBMIT BUTTON */}
            <button
              className="auth-submit"
              type="submit"
              disabled={loading}
            >
              {loading
                ? <span className="auth-spinner" />
                : "Sign In"}
            </button>

          </form>

          {/* FOOTER → navigate to register page */}
          <p className="auth-footer-text">
            Don't have an account?{" "}
            <Link
              to="/register"
              className="auth-link"
            >
              Create one
            </Link>
          </p>

        </div>
      </div>
    </div>
  );
}