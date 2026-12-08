 import { useEffect, useState } from "react";
import { articleApi, getErrorMessage } from "../api";
import { useAuth } from "../context/AuthContext";
import StatusBadge from "../components/StatusBadge";

export default function ContributorDashboard() {
  const { user } = useAuth();
  const [articles, setArticles] = useState([]);
  const [form, setForm] = useState({ title: "", content: "" });
  const [error, setError] = useState(""); const [message, setMessage] = useState("");
  async function load() {
    try { const r = await articleApi.mine(); const d = r.data; setArticles(Array.isArray(d) ? d : d.articles || []); }
    catch (e) { setError(getErrorMessage(e)); }
  }
  useEffect(() => { load(); }, []);
  async function submit(e) {
    e.preventDefault(); setError(""); setMessage("");
    try { await articleApi.create(form); setForm({ title: "", content: "" }); setMessage("Article submitted for review."); load(); }
    catch (e) { setError(getErrorMessage(e)); }
  }
  return <div className="page">
    <div className="heading"><div><span className="eyebrow">CONTRIBUTOR WORKSPACE</span><h1>Hello, {user?.name}</h1><p className="muted">Create articles and track their review status.</p></div><span className="role">CONTRIBUTOR</span></div>
    <div className="columns">
      <section className="card"><h2>Submit an article</h2><p className="muted">An admin must review your article before publication.</p>
        {error && <div className="error">{error}</div>}{message && <div className="success">{message}</div>}
        <form className="form" onSubmit={submit}>
          <label>Title<input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required /></label>
          <label>Content<textarea rows="7" value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} required /></label>
          <button className="btn primary">Submit for review</button>
        </form>
      </section>
      <section className="card"><div className="row"><h2>My articles</h2><button className="btn light small" onClick={load}>Refresh</button></div>
        {articles.length === 0 ? <p className="empty">No articles found yet.</p> : articles.map(a => <div className="article-row" key={a._id}><div><b>{a.title}</b><p>{(a.content || "").slice(0, 100)}</p></div><StatusBadge status={a.status} /></div>)}
      </section>
    </div>
  </div>;
}
