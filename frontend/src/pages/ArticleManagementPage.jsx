import { useEffect, useState } from "react";
import { Copy, Edit3, ExternalLink, FileText, Plus, Search, Trash2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { articleApi, categoryApi, getErrorMessage } from "../api";
import StatusBadge from "../components/StatusBadge";

const pageSize = 10;

export default function ArticleManagementPage() {
  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("ALL");
  const [category, setCategory] = useState("ALL");
  const [sort, setSort] = useState("latest");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [selected, setSelected] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loadedKey, setLoadedKey] = useState("");
  const navigate = useNavigate();
  const requestKey = JSON.stringify([query, status, category, sort, page]);
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    const timer = setTimeout(() => { setQuery(search.trim()); setPage(1); }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    categoryApi.list().then(response => setCategories(response.data))
      .catch(requestError => setError(getErrorMessage(requestError)));
  }, []);

  useEffect(() => {
    let active = true;
    articleApi.manage({ q: query, status, category, sort, page, limit: pageSize })
      .then(response => {
        if (!active) return;
        setError("");
        setArticles(response.data.articles || []);
        setTotal(response.data.total || 0);
        setPages(Math.max(1, response.data.pages || 1));
        setSelected([]);
        setLoadedKey(requestKey);
      })
      .catch(requestError => {
        if (!active) return;
        setArticles([]);
        setError(getErrorMessage(requestError));
        setLoadedKey(requestKey);
      });
    return () => { active = false; };
  }, [query, status, category, sort, page, requestKey]);

  async function removeArticle(articleId) {
    if (!window.confirm("Delete this article permanently? This cannot be undone.")) return;
    setError("");
    try {
      await articleApi.remove(articleId);
      setMessage("Article deleted.");
      setArticles(current => current.filter(article => article._id !== articleId));
      setTotal(current => Math.max(0, current - 1));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  async function duplicateArticle(articleId) {
    setError("");
    try {
      const response = await articleApi.duplicate(articleId);
      navigate(`/dashboard/articles/${response.data.article._id}/edit`);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  async function changeStatus(article, nextStatus) {
    setError("");
    setMessage("");
    if (nextStatus === "APPROVED" && !window.confirm("Publish this article now? It will be visible in the public library.")) return;
    try {
      await articleApi.updateStatus(article._id, { status: nextStatus });
      setMessage(`Article ${nextStatus === "APPROVED" ? "published" : "unpublished"}.`);
      setArticles(current => current.map(item => item._id === article._id ? { ...item, status: nextStatus } : item));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  async function bulkDelete() {
    if (!selected.length || !window.confirm(`Permanently delete ${selected.length} selected articles?`)) return;
    setError("");
    const results = await Promise.allSettled(selected.map(id => articleApi.remove(id)));
    const failed = results.filter(result => result.status === "rejected").length;
    const removed = results.length - failed;
    setArticles(current => current.filter(article => !selected.includes(article._id) || results[selected.indexOf(article._id)]?.status === "rejected"));
    setTotal(current => Math.max(0, current - removed));
    setSelected([]);
    if (failed) setError(`${failed} article${failed === 1 ? "" : "s"} could not be deleted.`);
    else setMessage(`${removed} article${removed === 1 ? "" : "s"} deleted.`);
  }

  function toggleSelected(id) {
    setSelected(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);
  }

  function togglePageSelection() {
    const pageIds = articles.map(article => article._id);
    setSelected(current => pageIds.every(id => current.includes(id))
      ? current.filter(id => !pageIds.includes(id))
      : [...new Set([...current, ...pageIds])]);
  }

  return <div className="dashboard-page">
    <div className="dashboard-page-heading">
      <div><span className="eyebrow">CONTENT MANAGEMENT</span><h1>Edit articles</h1><p>Search, filter, and manage your published stories and drafts.</p></div>
      <Link className="btn primary" to="/dashboard/articles/new"><Plus size={17} /> Create article</Link>
    </div>
    {error && <div className="error" role="alert">{error}</div>}
    {message && <div className="success" role="status">{message}</div>}
    <section className="dashboard-panel">
      <div className="article-filters">
        <label className="dashboard-search"><Search size={17} /><input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search title or tags" aria-label="Search articles" /></label>
        <select value={category} onChange={event => { setCategory(event.target.value); setPage(1); }} aria-label="Filter by category">
          <option value="ALL">All categories</option>{categories.map(item => <option value={item.slug} key={item._id}>{item.name}</option>)}
        </select>
        <select value={status} onChange={event => { setStatus(event.target.value); setPage(1); }} aria-label="Filter by status">
          <option value="ALL">All statuses</option><option value="DRAFT">Draft</option><option value="PENDING">Pending review</option><option value="APPROVED">Published</option><option value="SCHEDULED">Scheduled</option><option value="REJECTED">Rejected</option>
        </select>
        <select value={sort} onChange={event => { setSort(event.target.value); setPage(1); }} aria-label="Sort articles">
          <option value="latest">Recently updated</option><option value="oldest">Oldest first</option>
        </select>
      </div>
      {selected.length > 0 && <div className="bulk-toolbar"><span>{selected.length} selected</span><button className="btn danger small" type="button" onClick={bulkDelete}><Trash2 size={15} /> Delete selected</button></div>}
      <div className="table-scroll">
        <table className="management-table">
          <thead><tr>
            <th><input type="checkbox" aria-label="Select all articles on this page" checked={articles.length > 0 && articles.every(article => selected.includes(article._id))} onChange={togglePageSelection} /></th>
            <th>Article</th><th>Category</th><th>Status</th><th>Views</th><th>Published</th><th>Actions</th>
          </tr></thead>
          <tbody>
            {!loading && articles.map(article => <tr key={article._id}>
              <td><input type="checkbox" aria-label={`Select ${article.title || "untitled article"}`} checked={selected.includes(article._id)} onChange={() => toggleSelected(article._id)} /></td>
              <td><div className="table-article-cell">
                {article.coverImage ? <img src={article.coverImage} alt="" /> : <span className="table-cover-placeholder"><FileTextIcon /></span>}
                <span><strong>{article.title || "Untitled draft"}</strong><small>{article.description || article.subtitle || "No description yet"}</small></span>
              </div></td>
              <td>{article.category?.split("-").join(" ") || "Technology"}</td>
              <td><StatusBadge status={article.status} /></td>
              <td>{article.views || 0}</td>
              <td>{article.publishedAt ? new Date(article.publishedAt).toLocaleDateString() : "—"}</td>
              <td><div className="table-actions">
                {article.status === "APPROVED" && <Link className="icon-button" to={`/articles/${article.slug || article._id}`} title="View article" aria-label="View article"><ExternalLink size={16} /></Link>}
                <Link className="icon-button" to={`/dashboard/articles/${article._id}/edit`} title="Edit article" aria-label="Edit article"><Edit3 size={16} /></Link>
                <button className="icon-button" type="button" title="Duplicate article" aria-label="Duplicate article" onClick={() => duplicateArticle(article._id)}><Copy size={16} /></button>
                {article.status !== "APPROVED" && <button className="btn primary small" type="button" onClick={() => changeStatus(article, "APPROVED")}>Publish</button>}
                {article.status === "APPROVED" && <button className="btn light small" type="button" onClick={() => changeStatus(article, "DRAFT")}>Unpublish</button>}
                <button className="icon-button danger-icon" type="button" title="Delete article" aria-label="Delete article" onClick={() => removeArticle(article._id)}><Trash2 size={16} /></button>
              </div></td>
            </tr>)}
            {loading && <tr><td colSpan="7" className="table-empty">Loading articles...</td></tr>}
            {!loading && articles.length === 0 && <tr><td colSpan="7" className="table-empty">No articles match these filters.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="table-footer"><span>{total} {total === 1 ? "article" : "articles"}</span><div><button className="btn light small" type="button" disabled={page <= 1} onClick={() => setPage(current => current - 1)}>Previous</button><span>Page {page} of {pages}</span><button className="btn light small" type="button" disabled={page >= pages} onClick={() => setPage(current => current + 1)}>Next</button></div></div>
    </section>
  </div>;
}

function FileTextIcon() {
  return <FileText size={18} />;
}
