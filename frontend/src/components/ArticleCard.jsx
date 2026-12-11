import { useState } from "react";
import { Bookmark, BookmarkCheck, Clock3 } from "lucide-react";
import { Link } from "react-router-dom";
import { bookmarkApi, getErrorMessage } from "../api";
import { useAuth } from "../context/AuthContext";

function categoryLabel(value) {
  return String(value || "Technology").split("-").map(part => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
}

function readingMinutes(article) {
  const words = String(article.content || "").trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export default function ArticleCard({ article, saved = false, onBookmark }) {
  const { user } = useAuth();
  const [bookmarked, setBookmarked] = useState(saved);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function toggleBookmark(event) {
    event.preventDefault();
    event.stopPropagation();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (bookmarked) await bookmarkApi.remove(article._id);
      else await bookmarkApi.save(article._id);
      setBookmarked(!bookmarked);
      onBookmark?.(article._id, !bookmarked);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  const summary = article.description || article.subtitle || String(article.content || "").replace(/[#*`>]/g, "").slice(0, 170);
  const published = article.publishedAt || article.createdAt;

  return <article className="dashboard-article-card">
    <Link className="article-card-main" to={`/articles/${article.slug || article._id}`}>
      {article.coverImage
        ? <img className="article-cover" src={article.coverImage} alt="" loading="lazy" />
        : <div className="article-cover article-cover-placeholder"><span>{categoryLabel(article.category)}</span></div>}
      <div className="article-card-copy">
        <div className="article-card-meta"><span>{categoryLabel(article.category)}</span><span>{published ? new Date(published).toLocaleDateString() : "Recently published"}</span></div>
        <h3>{article.title || "Untitled draft"}</h3>
        <p>{summary || "Open this article to read the full story."}</p>
        <div className="article-card-author">
          <span className="mini-avatar">{String(article.author?.name || "A").slice(0, 1).toUpperCase()}</span>
          <span>{article.author?.name || "The Article Spot"}</span>
          <span className="read-time"><Clock3 size={14} /> {readingMinutes(article)} min read</span>
        </div>
      </div>
    </Link>
    {(onBookmark || user) && <button className={`icon-button article-bookmark ${bookmarked ? "is-saved" : ""}`} type="button" aria-label={bookmarked ? "Remove bookmark" : "Save article"} disabled={busy} onClick={toggleBookmark}>
      {bookmarked ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
    </button>}
    {error && <span className="inline-error">{error}</span>}
  </article>;
}
