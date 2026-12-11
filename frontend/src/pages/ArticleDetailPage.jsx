import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Bookmark, BookmarkCheck, Clock3, MessageCircle, Send } from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { articleApi, bookmarkApi, commentApi, getErrorMessage, historyApi } from "../api";
import { useAuth } from "../context/AuthContext";
import MarkdownContent from "../components/MarkdownContent";

function estimateMinutes(content) {
  const wordCount = String(content || "").trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(wordCount / 200));
}

export default function ArticleDetailPage() {
  const { idOrSlug } = useParams();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const [article, setArticle] = useState(null);
  const [comments, setComments] = useState([]);
  const [comment, setComment] = useState("");
  const [bookmarked, setBookmarked] = useState(false);
  const [error, setError] = useState("");
  const [loadedPath, setLoadedPath] = useState("");
  const [sending, setSending] = useState(false);
  const contentRef = useRef(null);
  const lastProgress = useRef(-1);
  const timer = useRef(null);

  const trackProgress = useCallback((progress) => {
    if (!user || !article || progress === lastProgress.current) return;
    lastProgress.current = progress;
    historyApi.track(article._id, { progress }).catch(requestError => setError(getErrorMessage(requestError)));
  }, [article, user]);

  useEffect(() => {
    let active = true;
    Promise.allSettled([articleApi.publishedById(idOrSlug), commentApi.list(idOrSlug)])
      .then(([articleResult, commentResult]) => {
        if (!active) return;
        if (articleResult.status === "rejected") throw articleResult.reason;
        const nextArticle = articleResult.value.data;
        setArticle(nextArticle);
        setError("");
        setComments([]);
        setBookmarked(false);
        if (commentResult.status === "fulfilled") setComments(commentResult.value.data);
        else setError(getErrorMessage(commentResult.reason));
        lastProgress.current = -1;
        if (user) {
          bookmarkApi.list().then(response => {
            if (active) setBookmarked(response.data.some(item => String(item.article?._id) === String(nextArticle._id)));
          }).catch(requestError => { if (active) setError(getErrorMessage(requestError)); });
          historyApi.track(nextArticle._id, { progress: 0 }).catch(requestError => {
            if (active) setError(getErrorMessage(requestError));
          });
          if (searchParams.has("continue")) {
            const progress = Math.min(100, Math.max(0, Number(searchParams.get("continue")) || 0));
            window.setTimeout(() => {
              const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
              window.scrollTo({ top: maxScroll * progress / 100, behavior: "smooth" });
            }, 250);
          }
        }
      })
      .catch(requestError => {
        if (active) {
          setArticle(null);
          setError(getErrorMessage(requestError));
        }
      })
      .finally(() => { if (active) setLoadedPath(idOrSlug); });
    return () => { active = false; window.clearTimeout(timer.current); };
  }, [idOrSlug, searchParams, user]);

  useEffect(() => {
    if (!user || !article) return undefined;
    function onScroll() {
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        const element = contentRef.current;
        if (!element) return;
        const rect = element.getBoundingClientRect();
        const progress = Math.round(Math.min(100, Math.max(0, ((window.innerHeight - rect.top) / (rect.height + window.innerHeight)) * 100)));
        if (progress === 100 || Math.abs(progress - lastProgress.current) >= 5) trackProgress(progress);
      }, 700);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(timer.current);
    };
  }, [article, trackProgress, user]);

  async function toggleBookmark() {
    setError("");
    try {
      if (bookmarked) await bookmarkApi.remove(article._id);
      else await bookmarkApi.save(article._id);
      setBookmarked(current => !current);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  async function submitComment(event) {
    event.preventDefault();
    if (!comment.trim()) return;
    setSending(true);
    setError("");
    try {
      const response = await commentApi.create({ articleId: article._id, content: comment.trim() });
      setComments(current => [response.data, ...current]);
      setComment("");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSending(false);
    }
  }

  if (loadedPath !== idOrSlug) return <div className="page"><section className="card empty">Loading article...</section></div>;
  if (!article) return <div className="page"><Link className="article-back-link" to="/articles"><ArrowLeft size={16} /> Back to articles</Link>{error && <div className="error" role="alert">{error}</div>}</div>;

  return <article className="page article-detail-page">
    <Link className="article-back-link" to="/articles"><ArrowLeft size={16} /> Back to articles</Link>
    {error && <div className="error" role="alert">{error}</div>}
    <header className="article-detail-header">
      <span className="eyebrow">{String(article.category || "Technology").replace(/-/g, " ")}</span>
      <h1>{article.title}</h1>
      {article.subtitle && <p className="article-detail-subtitle">{article.subtitle}</p>}
      {article.description && <p className="article-detail-description">{article.description}</p>}
      <div className="article-detail-byline">
        <span className="profile-avatar">{article.author?.avatar ? <img src={article.author.avatar} alt="" /> : String(article.author?.name || "A").slice(0, 1).toUpperCase()}</span>
        <span><strong>{article.author?.name || "The Article Spot"}</strong><small>{article.publishedAt ? new Date(article.publishedAt).toLocaleDateString() : "Recently published"}</small></span>
        <span className="read-time"><Clock3 size={15} /> {estimateMinutes(article.content)} min read</span>
        {user && <button className={`btn ${bookmarked ? "light" : "primary"} small`} type="button" onClick={toggleBookmark}>{bookmarked ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}{bookmarked ? "Saved" : "Save article"}</button>}
      </div>
    </header>
    {article.coverImage && <img className="article-detail-cover" src={article.coverImage} alt="" />}
    <div ref={contentRef} className={`article-detail-content reading-size-${user?.preferences?.readingFontSize || "medium"}`}><MarkdownContent content={article.content} /></div>
    {article.tags?.length > 0 && <div className="article-tags">{article.tags.map(tag => <span key={tag}>#{tag}</span>)}</div>}
    <section className="article-comments">
      <div className="panel-heading"><div><h2><MessageCircle size={19} /> Discussion</h2><p>{comments.length} {comments.length === 1 ? "comment" : "comments"}</p></div></div>
      {user ? <form className="comment-form" onSubmit={submitComment}><label htmlFor="article-comment">Add to the discussion</label><textarea id="article-comment" rows="3" maxLength="2000" value={comment} onChange={event => setComment(event.target.value)} placeholder="Share a thoughtful response..." required /><button className="btn primary" type="submit" disabled={sending || !comment.trim()}>{sending ? "Posting..." : <><Send size={15} /> Post comment</>}</button></form>
        : <p className="comment-signin"><Link to="/login">Sign in</Link> to join the discussion.</p>}
      {comments.length ? <div className="comment-list">{comments.map(item => <article className="comment-item" key={item._id}><span className="profile-avatar">{item.author?.avatar ? <img src={item.author.avatar} alt="" /> : String(item.author?.name || "R").slice(0, 1).toUpperCase()}</span><div><div className="comment-meta"><strong>{item.author?.name || "Reader"}</strong><time>{new Date(item.createdAt).toLocaleDateString()}</time></div><p>{item.content}</p></div></article>)}</div> : <p className="panel-empty">No comments yet. Start the conversation.</p>}
    </section>
  </article>;
}
