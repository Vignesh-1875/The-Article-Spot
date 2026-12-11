import { useEffect, useState } from "react";
import { Clock3, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { getErrorMessage, historyApi } from "../api";

export default function ReadingHistoryPage() {
  const [history, setHistory] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    historyApi.list()
      .then(response => { if (active) setHistory(response.data); })
      .catch(requestError => { if (active) setError(getErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function removeEntry(id) {
    try {
      await historyApi.remove(id);
      setHistory(current => current.filter(item => item._id !== id));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  async function clearHistory() {
    if (!window.confirm("Clear your entire reading history? This cannot be undone.")) return;
    try {
      await historyApi.clear();
      setHistory([]);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  return <div className="dashboard-page">
    <div className="dashboard-page-heading"><div><span className="eyebrow">YOUR READING</span><h1>Reading history</h1><p>Continue an article or revisit something you’ve already read.</p></div>{history.length > 0 && <button className="btn light" type="button" onClick={clearHistory}><Trash2 size={16} /> Clear history</button>}</div>
    {error && <div className="error" role="alert">{error}</div>}
    <section className="dashboard-panel">
      <div className="panel-heading"><div><h2>Recently read</h2><p>{history.length} articles in your history</p></div></div>
      {loading && <div className="dashboard-loading">Loading reading history...</div>}
      {!loading && !history.length && <div className="dashboard-empty"><Clock3 size={24} /><strong>No reading history yet</strong><span>Open an article to start tracking your reading.</span><Link className="btn primary" to="/articles">Explore articles</Link></div>}
      {!loading && <div className="history-list">{history.map(item => <article className="history-row" key={item._id}>
        {item.article?.coverImage ? <img src={item.article.coverImage} alt="" /> : <span className="history-cover"><Clock3 size={20} /></span>}
        <div className="history-copy"><span className="history-category">{item.article?.category?.split("-").join(" ") || "Technology"}</span><h3>{item.article?.title || "Unavailable article"}</h3><span>Last read {new Date(item.lastReadAt).toLocaleDateString()} · {item.progress}% complete</span>
          <div className="progress-track"><span style={{ width: `${item.progress}%` }} /></div>
        </div>
        <div className="history-actions">{item.article && <Link className="btn primary small" to={`/articles/${item.article.slug || item.article._id}?continue=${item.progress}`}>Continue reading</Link>}<button className="icon-button" type="button" aria-label="Remove from reading history" title="Remove from history" onClick={() => removeEntry(item._id)}><Trash2 size={16} /></button></div>
      </article>)}</div>}
    </section>
  </div>;
}
