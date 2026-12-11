import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../api";
import ThemeToggle from "../components/ThemeToggle";

export default function Login({ theme, onToggleTheme }) {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  function change(e) { setForm({ ...form, [e.target.name]: e.target.value }); }
  async function submit(e) {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      await login(form);
      navigate("/dashboard");
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setBusy(false); }
  }
  return <div className="auth">
    <ThemeToggle theme={theme} onToggle={onToggleTheme} className="auth-theme-toggle" />
    <section className="welcome"><span>THE ARTICLE SPOT</span><h1>Good ideas deserve a place to grow.</h1><p>Discover thoughtful articles, share what you know, and help a community of ideas take shape.</p><p>Authors can publish stories directly or submit them for editorial review.</p></section>
    <section className="auth-side"><form className="card auth-card" onSubmit={submit}>
      <div className="brand"><span className="mark">A</span> The Article Spot</div>
      <span className="eyebrow">WELCOME BACK</span><h2>Sign in to your account</h2><p className="muted">Enter your account details to continue.</p>
      {error && <div className="error">{error}</div>}
      <label>Email address<input name="email" type="email" value={form.email} onChange={change} placeholder="you@example.com" autoComplete="email" required /></label>
      <label>Password<input name="password" type="password" value={form.password} onChange={change} placeholder="Your password" autoComplete="current-password" required /></label>
      <button className="btn primary full" disabled={busy}>{busy ? "Signing in..." : "Sign in"}</button>
      <p className="switch">New contributor? <Link to="/register">Create an account</Link></p>
    </form></section>
  </div>;
}
