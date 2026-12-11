import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import form from "../components/Form.module.css";
import styles from "./AuthForm.module.css";

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  // The page the user tried to open before being sent here
  const destination = location.state?.from?.pathname || "/";

  if (user) return <Navigate to={destination} replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Fill in the email and the password.");
      return;
    }
    setSending(true);
    try {
      await login(email, password);
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <section className={`panel ${styles.wrap}`}>
      <h2 className="section-title">Log in</h2>
      <form className={form.form} onSubmit={handleSubmit} noValidate>
        <label className={form.label} htmlFor="login-email">
          Email
        </label>
        <input
          id="login-email"
          className={form.field}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          data-testid="login-email"
        />
        <label className={form.label} htmlFor="login-password">
          Password
        </label>
        <input
          id="login-password"
          className={form.field}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          data-testid="login-password"
        />
        {error && (
          <p className={form.error} role="alert" data-testid="login-error">
            {error}
          </p>
        )}
        <button type="submit" className={form.button} disabled={sending} data-testid="login-submit">
          {sending ? "Checking..." : "Log in"}
        </button>
      </form>
      <p className={styles.alt}>
        No account yet? <Link to="/register">Create one</Link>
      </p>
      <p className={styles.demo}>Demo account: ana@carlog.local / parola123</p>
    </section>
  );
}