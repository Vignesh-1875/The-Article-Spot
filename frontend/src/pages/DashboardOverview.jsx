import { useEffect, useState } from "react";
import { Bookmark, BookOpen, FileText, Plus, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import { dashboardApi, getErrorMessage, recommendationApi } from "../api";
import { useAuth } from "../context/AuthContext";
import ArticleCard from "../components/ArticleCard";

function StatCard({ icon: Icon, label, value, note, tone }) {
  return <article className="stat-card">
    <span className={`stat-icon ${tone}`}><Icon size={20} /></span>
    <span className="stat-label">{label}</span>
    <strong className="stat-value">{value}</strong>
    <span className="stat-note">{note}</span>
  </article>;
}

export default function DashboardOverview() {
  const { user } = useAuth();
  const [overview, setOverview] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([dashboardApi.overview(), recommendationApi.list({ limit: 3 })])
      .then(([dashboardResponse, recommendationResponse]) => {
        setOverview(dashboardResponse.data);
        setRecommendations(recommendationResponse.data.recommended || []);
      })
      .catch(requestError => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false));
  }, []);

  const stats = overview?.stats || {};
  const activity = overview?.activity || [];
  const maxReads = Math.max(1, ...activity.map(day => day.reads));
  const isAuthor = ["AUTHOR", "CONTRIBUTOR", "ADMIN"].includes(user?.role);

  return <div className="dashboard-page">
    <div className="dashboard-page-heading">
      <div>
        <span className="eyebrow">YOUR OVERVIEW</span>
        <h1>Welcome back, {user?.name?.split(" ")[0] || "there"}.</h1>
        <p>Here’s what’s happening with your reading and writing.</p>
      </div>
      <div className="quick-actions">
        <Link className="btn light" to="/articles"><BookOpen size={16} /> Explore articles</Link>
        {isAuthor && <Link className="btn primary" to="/dashboard/articles/new"><Plus size={17} /> Create article</Link>}
      </div>
    </div>

    {error && <div className="error" role="alert">{error}</div>}
    {loading && <div className="dashboard-loading">Loading your workspace...</div>}

    {!loading && overview && <>
      <section className="dashboard-stats grid gap-4" aria-label="Your article activity">
        <StatCard icon={BookOpen} label="Articles read" value={stats.totalRead ?? 0} note="Across your reading history" tone="blue" />
        <StatCard icon={Bookmark} label="Saved articles" value={stats.totalSaved ?? 0} note="Ready for you to revisit" tone="violet" />
        <StatCard icon={FileText} label={isAuthor ? "Published articles" : "Articles in library"} value={stats.totalPublished ?? 0} note={isAuthor ? "Live in the public library" : "Stories to explore" } tone="green" />
        <StatCard icon={TrendingUp} label={isAuthor ? "Your library" : "Topics followed"} value={isAuthor ? (stats.totalWritten ?? 0) : (stats.totalInterests ?? 0)} note={isAuthor ? "Articles you can manage" : "Used for your recommendations"} tone="amber" />
      </section>

      <section className="dashboard-two-column">
        <article className="dashboard-panel activity-panel">
          <div className="panel-heading"><div><h2>Reading activity</h2><p>Your reading over the last seven days</p></div><span className="panel-period">7 DAYS</span></div>
          {activity.length === 0 || !activity.some(day => day.reads > 0)
            ? <div className="chart-empty">Start reading an article and your activity will show here.</div>
            : <div className="activity-chart" role="img" aria-label="Reading activity chart for the last seven days">
              {activity.map(day => <div className="activity-day" key={day.date}>
                <span className="activity-count">{day.reads || ""}</span>
                <div className="activity-bar-track"><span className="activity-bar" style={{ height: `${Math.max(8, day.reads / maxReads * 100)}%` }} /></div>
                <span className="activity-label">{day.label}</span>
              </div>)}
            </div>}
        </article>
        <article className="dashboard-panel profile-summary">
          <div className="profile-summary-top">
            <span className="profile-avatar large">{user?.avatar ? <img src={user.avatar} alt="" /> : String(user?.name || "U").slice(0, 1).toUpperCase()}</span>
            <div><h2>{user?.name}</h2><p>{user?.headline || user?.role?.toLowerCase()}</p></div>
          </div>
          <div className="profile-summary-details"><span>{user?.email}</span><span>{user?.username ? `@${user.username}` : "Add a username to your profile"}</span></div>
          <Link className="profile-edit-link" to="/dashboard/profile">View and edit profile <span aria-hidden="true">→</span></Link>
        </article>
      </section>

      <section className="dashboard-two-column dashboard-lower-grid">
        <article className="dashboard-panel">
          <div className="panel-heading"><div><h2>Recently viewed</h2><p>Pick up where you left off</p></div><Link to="/dashboard/history">View history</Link></div>
          {overview.recentlyRead?.length
            ? <div className="compact-article-list">{overview.recentlyRead.map(item => item.article && <Link className="compact-article" key={item._id} to={`/articles/${item.article.slug || item.article._id}`}>
              <span className="compact-article-icon"><BookOpen size={17} /></span><span className="compact-article-text"><strong>{item.article.title}</strong><small>{item.progress}% complete · {new Date(item.lastReadAt).toLocaleDateString()}</small></span><span className="compact-arrow">→</span>
            </Link>)}</div>
            : <p className="panel-empty">Articles you read will appear here.</p>}
        </article>
        <article className="dashboard-panel">
          <div className="panel-heading"><div><h2>Recently saved</h2><p>Articles in your reading list</p></div><Link to="/dashboard/saved">View saved</Link></div>
          {overview.recentlySaved?.length
            ? <div className="compact-article-list">{overview.recentlySaved.map(item => item.article && <Link className="compact-article" key={item._id} to={`/articles/${item.article.slug || item.article._id}`}>
              <span className="compact-article-icon"><Bookmark size={17} /></span><span className="compact-article-text"><strong>{item.article.title}</strong><small>Saved {new Date(item.createdAt).toLocaleDateString()}</small></span><span className="compact-arrow">→</span>
            </Link>)}</div>
            : <p className="panel-empty">Saved articles will appear here.</p>}
        </article>
        <article className="dashboard-panel">
          <div className="panel-heading"><div><h2>Popular topics</h2><p>What readers are exploring</p></div></div>
          {overview.popularTopics?.length
            ? <div className="topic-list">{overview.popularTopics.map(topic => <Link className="topic-chip" key={topic._id} to={`/articles?category=${encodeURIComponent(topic._id)}`}><span>{topic._id.split("-").join(" ")}</span><small>{topic.articles} articles</small></Link>)}</div>
            : <p className="panel-empty">Topics will appear as articles are published.</p>}
        </article>
      </section>

      <section className="dashboard-panel recommendations-panel">
        <div className="panel-heading"><div><h2>Picked for you</h2><p>Recommendations based on your interests and reading history</p></div><Link to="/dashboard/recommendations">See all recommendations</Link></div>
        {recommendations.length
          ? <div className="dashboard-article-grid">{recommendations.map(article => <ArticleCard key={article._id} article={article} />)}</div>
          : <p className="panel-empty">Choose a few topics in your recommendations page to personalize your reading.</p>}
      </section>
    </>}
  </div>;
}
