import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FileText, Plus } from "lucide-react";
import { articleApi, getErrorMessage } from "../api";
import StatusBadge from "../components/StatusBadge";

export default function MyArticlesPage() {
  const [articles, setArticles] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    articleApi.mine()
      .then(response => setArticles(Array.isArray(response.data) ? response.data : response.data.articles || []))
      .catch(requestError => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false));
  }, []);

  const counts = articles.reduce((result, article) => {
    result[article.status] = (result[article.status] || 0) + 1;
    return result;
  }, {});

  return <div className="dashboard-page">
    <div className="dashboard-page-heading">
      <div><span className="eyebrow">AUTHOR STUDIO</span><h1>My articles</h1><p>Keep track of every story you’ve drafted, submitted, or published.</p></div>
      <Link className="btn primary" to="/dashboard/articles/new"><Plus size={17} /> Create article</Link>
    </div>
    {error && <div className="error" role="alert">{error}</div>}
    <div className="article-status-summary">
      {["DRAFT", "PENDING", "APPROVED", "SCHEDULED"].map(status => <div className="status-summary-item" key={status}><StatusBadge status={status} /><strong>{counts[status] || 0}</strong></div>)}
    </div>
    <section className="dashboard-panel">
      <div className="panel-heading"><div><h2>Your writing</h2><p>{articles.length} total {articles.length === 1 ? "article" : "articles"}</p></div><Link to="/dashboard/articles">Manage articles</Link></div>
      {loading && <div className="dashboard-loading">Loading your articles...</div>}
      {!loading && articles.length === 0 && <div className="dashboard-empty"><FileText size={25} /><strong>Your article library starts here</strong><span>Draft an idea or publish a story for readers.</span><Link className="btn primary" to="/dashboard/articles/new">Write your first article</Link></div>}
      {!loading && articles.length > 0 && <div className="my-article-list">
        {articles.map(article => <article className="my-article-row" key={article._id}>
          <div className="my-article-main">
            {article.coverImage ? <img src={article.coverImage} alt="" /> : <span className="my-article-placeholder"><FileText size={18} /></span>}
            <div><Link to={article.status === "APPROVED" ? `/articles/${article.slug || article._id}` : `/dashboard/articles/${article._id}/edit`}><strong>{article.title || "Untitled draft"}</strong></Link><small>{article.category?.split("-").join(" ") || "Technology"} · Updated {new Date(article.updatedAt).toLocaleDateString()}</small></div>
          </div>
          <StatusBadge status={article.status} />
        </article>)}
      </div>}
    </section>
  </div>;
}
