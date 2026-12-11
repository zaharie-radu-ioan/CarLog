import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import form from "../components/Form.module.css";
import styles from "./AuthForm.module.css";

const PASSWORD_MIN = 8;

export default function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  if (user) return <Navigate to="/" replace />;

  // Returns the first problem, or "" if everything is fine
  function validate() {
    if (!name.trim()) return "The name is required.";
    if (!email.includes("@")) return "Invalid email.";
    if (password.length < PASSWORD_MIN) {
      return `The password needs at least ${PASSWORD_MIN} characters.`;
    }
    if (password !== confirm) return "The passwords do not match.";
    return "";
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const message = validate();
    if (message) {
      setError(message);
      return;
    }
    setSending(true);
    try {
      await register(name.trim(), email, password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.message); // e.g. 409: the email is already used
    } finally {
      setSending(false);
    }
  }

  return (
    <section className={`panel ${styles.wrap}`}>
      <h2 className="section-title">New account</h2>
      <form className={form.form} onSubmit={handleSubmit} noValidate>
        <label className={form.label} htmlFor="register-name">
          Name
        </label>
        <input
          id="register-name"
          className={form.field}
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
        />
        <label className={form.label} htmlFor="register-email">
          Email
        </label>
        <input
          id="register-email"
          className={form.field}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
        />
        <label className={form.label} htmlFor="register-password">
          Password
        </label>
        <input
          id="register-password"
          className={form.field}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
        />
        <label className={form.label} htmlFor="register-confirm">
          Confirm password
        </label>
        <input
          id="register-confirm"
          className={form.field}
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="new-password"
        />
        {error && (
          <p className={form.error} role="alert">
            {error}
          </p>
        )}
        <button type="submit" className={form.button} disabled={sending}>
          {sending ? "Creating..." : "Create account"}
        </button>
      </form>
      <p className={styles.alt}>
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </section>
  );
}