import { useState, type FormEvent, type CSSProperties } from "react";
import { apiFetch } from "../api";

function formatFetchError(err: Error): string {
  if (err.message === "Failed to fetch" || err.name === "TypeError") {
    return "Cannot reach the server. Start the backend (e.g. from the backend folder: python app.py on 127.0.0.1:5000) and run the frontend with npm run dev.";
  }
  return err.message;
}

type AuthPageProps = {
  onAuthenticated: () => void;
};

type Tab = "login" | "register";

function AuthPage({ onAuthenticated }: AuthPageProps) {
  const [tab, setTab] = useState<Tab>("login");

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const inputStyle: CSSProperties = {
    display: "block",
    marginBottom: "12px",
    width: "100%",
    padding: "10px 12px",
    borderRadius: "8px",
    border: "1px solid #ccc",
    boxSizing: "border-box",
  };

  const tabBtn = (active: boolean): CSSProperties => ({
    flex: 1,
    padding: "10px 12px",
    border: "none",
    borderBottom: active ? "2px solid #111827" : "2px solid transparent",
    background: "none",
    cursor: "pointer",
    fontSize: "15px",
    fontWeight: active ? 600 : 400,
    color: active ? "#111827" : "#6b7280",
  });

  const handleLogin = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!loginEmail.trim() || !loginPassword) {
      setError("Please enter email and password.");
      return;
    }

    setSubmitting(true);
    apiFetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: loginEmail.trim(),
        password: loginPassword,
      }),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(
            typeof data.error === "string" ? data.error : "Login failed. Please try again."
          );
        }
        return data;
      })
      .then(() => {
        setSuccess("Signed in successfully.");
        setLoginPassword("");
        window.setTimeout(() => onAuthenticated(), 400);
      })
      .catch((err: Error) => setError(formatFetchError(err)))
      .finally(() => setSubmitting(false));
  };

  const handleRegister = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!username.trim() || !email.trim() || !password) {
      setError("Please enter username, email, and password.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setSubmitting(true);
    apiFetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: username.trim(),
        email: email.trim(),
        password,
      }),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(
            typeof data.error === "string" ? data.error : "Registration failed. Please try again."
          );
        }
        return data;
      })
      .then(() => {
        setSuccess("Account created. Signing you in…");
        setPassword("");
        setConfirmPassword("");
        window.setTimeout(() => onAuthenticated(), 600);
      })
      .catch((err: Error) => setError(formatFetchError(err)))
      .finally(() => setSubmitting(false));
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "#f5f7fb",
        padding: "32px",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div
        style={{
          maxWidth: "440px",
          margin: "0 auto",
          backgroundColor: "#ffffff",
          borderRadius: "16px",
          padding: "32px",
          boxShadow: "0 4px 12px rgba(0, 0, 0, 0.08)",
        }}
      >
        <h1 style={{ margin: "0 0 8px", fontSize: "28px" }}>Issue Tracker</h1>
        <p style={{ margin: "0 0 20px", color: "#666", fontSize: "14px" }}>
          Sign in or register to view and manage your issues.
        </p>

        <div style={{ display: "flex", marginBottom: "20px" }}>
          <button
            type="button"
            style={tabBtn(tab === "login")}
            onClick={() => {
              setTab("login");
              setError(null);
              setSuccess(null);
            }}
          >
            Sign in
          </button>
          <button
            type="button"
            style={tabBtn(tab === "register")}
            onClick={() => {
              setTab("register");
              setError(null);
              setSuccess(null);
            }}
          >
            Sign up
          </button>
        </div>

        {error ? (
          <div
            role="alert"
            style={{
              marginBottom: "12px",
              padding: "10px 12px",
              borderRadius: "8px",
              backgroundColor: "#fef2f2",
              color: "#b91c1c",
              fontSize: "14px",
            }}
          >
            {error}
          </div>
        ) : null}

        {success ? (
          <div
            role="status"
            style={{
              marginBottom: "12px",
              padding: "10px 12px",
              borderRadius: "8px",
              backgroundColor: "#ecfdf5",
              color: "#047857",
              fontSize: "14px",
            }}
          >
            {success}
          </div>
        ) : null}

        {tab === "login" ? (
          <form
            onSubmit={handleLogin}
            style={{
              padding: "20px",
              border: "1px solid #e5e7eb",
              borderRadius: "12px",
              backgroundColor: "#fafafa",
            }}
          >
            <label
              htmlFor="auth-login-email"
              style={{ display: "block", marginBottom: "4px", fontSize: "14px", color: "#374151" }}
            >
              Email
            </label>
            <input
              id="auth-login-email"
              type="email"
              autoComplete="email"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              style={inputStyle}
            />

            <label
              htmlFor="auth-login-password"
              style={{ display: "block", marginBottom: "4px", fontSize: "14px", color: "#374151" }}
            >
              Password
            </label>
            <input
              id="auth-login-password"
              type="password"
              autoComplete="current-password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              style={{ ...inputStyle, marginBottom: "16px" }}
            />

            <button
              type="submit"
              disabled={submitting}
              style={{
                padding: "10px 16px",
                borderRadius: "8px",
                border: "none",
                cursor: submitting ? "not-allowed" : "pointer",
                backgroundColor: submitting ? "#9ca3af" : "#111827",
                color: "#fff",
                fontWeight: 600,
              }}
            >
              {submitting ? "Submitting…" : "Sign in"}
            </button>
          </form>
        ) : (
          <form
            onSubmit={handleRegister}
            style={{
              padding: "20px",
              border: "1px solid #e5e7eb",
              borderRadius: "12px",
              backgroundColor: "#fafafa",
            }}
          >
            <label
              htmlFor="auth-reg-username"
              style={{ display: "block", marginBottom: "4px", fontSize: "14px", color: "#374151" }}
            >
              Username
            </label>
            <input
              id="auth-reg-username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              style={inputStyle}
            />

            <label
              htmlFor="auth-reg-email"
              style={{ display: "block", marginBottom: "4px", fontSize: "14px", color: "#374151" }}
            >
              Email
            </label>
            <input
              id="auth-reg-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={inputStyle}
            />

            <label
              htmlFor="auth-reg-password"
              style={{ display: "block", marginBottom: "4px", fontSize: "14px", color: "#374151" }}
            >
              Password
            </label>
            <input
              id="auth-reg-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={inputStyle}
            />

            <label
              htmlFor="auth-reg-confirm"
              style={{ display: "block", marginBottom: "4px", fontSize: "14px", color: "#374151" }}
            >
              Confirm password
            </label>
            <input
              id="auth-reg-confirm"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              style={{ ...inputStyle, marginBottom: "16px" }}
            />

            <button
              type="submit"
              disabled={submitting}
              style={{
                padding: "10px 16px",
                borderRadius: "8px",
                border: "none",
                cursor: submitting ? "not-allowed" : "pointer",
                backgroundColor: submitting ? "#9ca3af" : "#111827",
                color: "#fff",
                fontWeight: 600,
              }}
            >
              {submitting ? "Submitting…" : "Create account"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default AuthPage;
