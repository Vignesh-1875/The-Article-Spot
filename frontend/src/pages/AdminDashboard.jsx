import { useEffect, useState } from "react";
import { articleApi, getErrorMessage } from "../api";
import StatusBadge from "../components/StatusBadge";

export default function AdminDashboard() {
  const [articles, setArticles] = useState([]);
  const [error, setError] = useState(""); const [message, setMessage] = useState("");
  async function load() {
    setError("");
    try { const r = await articleApi.pending(); const d = r.data; setArticles(Array.isArray(d) ? d : d.articles || []); }
    catch (e) { setError(getErrorMessage(e)); }
  }
  useEffect(() => { load(); }, []);
  async function review(id, action) {
    setError(""); setMessage("");
    try {
      if (action === "approve") await articleApi.approve(id); else await articleApi.reject(id);
      setMessage(`Article ${action}d successfully.`); load();
    } catch (e) { setError(getErrorMessage(e)); }
  }
  return <div className="page">
    <div className="heading"><div><span className="eyebrow">ADMIN WORKSPACE</span><h1>Article review</h1><p className="muted">Review contributor submissions before publication.</p></div><span className="role admin-role">ADMIN</span></div>
    <section className="card"><div className="row"><div><h2>Pending articles</h2><p className="muted">Only approved articles become public.</p></div><button className="btn light small" onClick={load}>Refresh</button></div>
      {error && <div className="error">{error}</div>}{message && <div className="success">{message}</div>}
      {articles.length === 0 ? <p className="empty">No pending articles to review.</p> : articles.map(a => <article className="review" key={a._id}>
        <div className="row"><h3>{a.title}</h3><StatusBadge status={a.status} /></div><p className="muted">Submitted by {a.author?.name || a.authorName || "Contributor"}</p><p className="article-text">{a.content}</p>
        <div className="actions"><button className="btn primary" onClick={() => review(a._id, "approve")}>Approve</button><button className="btn danger" onClick={() => review(a._id, "reject")}>Reject</button></div>
      </article>)}
    </section>
  </div>;
}
