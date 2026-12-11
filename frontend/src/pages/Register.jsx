import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../api";
import ThemeToggle from "../components/ThemeToggle";

export default function Register({ theme, onToggleTheme }) {
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "READER" });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const { register } = useAuth(); const navigate = useNavigate();
  function change(e) { setForm({ ...form, [e.target.name]: e.target.value }); }
  async function submit(e) {
    e.preventDefault(); setError(""); setMessage(""); setBusy(true);
    try { await register(form); setMessage("Account created. Redirecting to login..."); setTimeout(() => navigate("/login"), 900); }
    catch (err) { setError(getErrorMessage(err)); }
    finally { setBusy(false); }
  }
  return <div className="auth">
    <ThemeToggle theme={theme} onToggle={onToggleTheme} className="auth-theme-toggle" />
    <section className="welcome"><span>THE ARTICLE SPOT</span><h1>Turn what you know into something worth sharing.</h1><p>Build your writer profile and send your articles to our editorial review team.</p></section>
    <section className="auth-side"><form className="card auth-card" onSubmit={submit}>
      <div className="brand"><span className="mark">A</span> The Article Spot</div>
      <span className="eyebrow">GET STARTED</span><h2>Create your account</h2><p className="muted">Join the community as a reader or author.</p>
      {error && <div className="error">{error}</div>}{message && <div className="success">{message}</div>}
      <label>Full name<input name="name" value={form.name} onChange={change} placeholder="Your name" required /></label>
      <label>Email address<input name="email" type="email" value={form.email} onChange={change} placeholder="you@example.com" required /></label>
      <label>Account type<select name="role" value={form.role} onChange={change}><option value="READER">Reader</option><option value="AUTHOR">Author</option></select></label>
      <label>Password<input name="password" type="password" minLength="6" value={form.password} onChange={change} placeholder="At least 6 characters" required /></label>
      <button className="btn primary full" disabled={busy}>{busy ? "Creating..." : "Create account"}</button>
      <p className="switch">Already registered? <Link to="/login">Sign in</Link></p>
      <p className="tiny">You can update your profile and interests at any time.</p>
    </form></section>
  </div>;
}
