import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../api";

export default function Register() {
  const [form, setForm] = useState({ name: "", email: "", password: "" });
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
    <section className="welcome"><span>JOIN YOUR TEAM</span><h1>Turn what you know into shared knowledge.</h1><p>Create a contributor account and submit helpful articles for administrator review.</p></section>
    <section className="auth-side"><form className="card auth-card" onSubmit={submit}>
      <div className="brand"><span className="mark">K</span> Knowledge Hub</div>
      <span className="eyebrow">GET STARTED</span><h2>Create contributor account</h2><p className="muted">Register to submit knowledge articles.</p>
      {error && <div className="error">{error}</div>}{message && <div className="success">{message}</div>}
      <label>Full name<input name="name" value={form.name} onChange={change} placeholder="Your name" required /></label>
      <label>Email address<input name="email" type="email" value={form.email} onChange={change} placeholder="you@example.com" required /></label>
      <label>Password<input name="password" type="password" minLength="6" value={form.password} onChange={change} placeholder="At least 6 characters" required /></label>
      <button className="btn primary full" disabled={busy}>{busy ? "Creating..." : "Create account"}</button>
      <p className="switch">Already registered? <Link to="/login">Sign in</Link></p>
      <p className="tiny">Public registration creates a CONTRIBUTOR account only.</p>
    </form></section>
  </div>;
}
