import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../api";

export default function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  function change(e) { setForm({ ...form, [e.target.name]: e.target.value }); }
  async function submit(e) {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      const user = await login(form);
      navigate(user.role === "ADMIN" ? "/admin" : "/contributor");
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setBusy(false); }
  }
  return <div className="auth">
    <section className="welcome"><span>INTERNAL KNOWLEDGE BASE</span><h1>Knowledge shared is knowledge multiplied.</h1><p>Submit useful articles, review team knowledge, and keep trusted information in one place.</p><p>✓ Contributor and administrator access</p><p>✓ Articles reviewed before publishing</p></section>
    <section className="auth-side"><form className="card auth-card" onSubmit={submit}>
      <div className="brand"><span className="mark">K</span> Knowledge Hub</div>
      <span className="eyebrow">WELCOME BACK</span><h2>Sign in to your account</h2><p className="muted">Enter your account details to continue.</p>
      {error && <div className="error">{error}</div>}
      <label>Email address<input name="email" type="email" value={form.email} onChange={change} placeholder="you@example.com" autoComplete="email" required /></label>
      <label>Password<input name="password" type="password" value={form.password} onChange={change} placeholder="Your password" autoComplete="current-password" required /></label>
      <button className="btn primary full" disabled={busy}>{busy ? "Signing in..." : "Sign in"}</button>
      <p className="switch">New contributor? <Link to="/register">Create an account</Link></p>
    </form></section>
  </div>;
}
