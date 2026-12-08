import { useEffect, useState } from "react";
import { articleApi, getErrorMessage } from "../api";
import StatusBadge from "../components/StatusBadge";

export default function PublishedArticles() {
  const [articles, setArticles] = useState([]); const [error, setError] = useState("");
  useEffect(() => {
    articleApi.published().then(r => {
      const d = r.data; const list = Array.isArray(d) ? d : d.articles || [];
      setArticles(list.filter(a => String(a.status).toUpperCase() === "APPROVED"));
    }).catch(e => setError(getErrorMessage(e)));
  }, []);
  return <div className="page">
    <div className="heading"><div><span className="eyebrow">KNOWLEDGE LIBRARY</span><h1>Published articles</h1><p className="muted">Browse articles approved by an administrator.</p></div></div>
    {error && <div className="error">{error}</div>}
    {articles.length === 0 ? <section className="card empty">No published articles available yet.</section> : <div className="published">{articles.map(a => <article className="card" key={a._id}><div className="row"><StatusBadge status={a.status} /><span className="muted">{a.author?.name || "Knowledge team"}</span></div><h2>{a.title}</h2><p className="article-text">{a.content}</p></article>)}</div>}
  </div>;
}
