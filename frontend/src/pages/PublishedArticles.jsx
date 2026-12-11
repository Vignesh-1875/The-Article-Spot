import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { articleApi, categoryApi, getErrorMessage } from "../api";
import { useAuth } from "../context/AuthContext";
import MarkdownContent from "../components/MarkdownContent";

function formatDate(value) {
  if (!value) return "Recently published";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Recently published"
    : new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(date);
}

export default function PublishedArticles() {
  const { user } = useAuth();
  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState("");
  const [loadedKey, setLoadedKey] = useState("");
  const [searchParams, setSearchParams] = useSearchParams();
  const category = searchParams.get("category") || "ALL";
  const requestKey = JSON.stringify([query, category, page]);
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    categoryApi.list().then(response => setCategories(response.data))
      .catch(loadError => setError(getErrorMessage(loadError)));
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => { setQuery(search.trim()); setPage(1); }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;
    articleApi.published({ q: query, category, page, limit: 12 })
      .then(response => {
        if (!active) return;
        setError("");
        setArticles(response.data.articles || []);
        setTotal(response.data.total || 0);
        setPages(Math.max(1, response.data.pages || 1));
        setLoadedKey(requestKey);
      })
      .catch(loadError => {
        if (!active) return;
        setArticles([]);
        setError(getErrorMessage(loadError));
        setLoadedKey(requestKey);
      });
    return () => { active = false; };
  }, [query, category, page, requestKey]);

  const actionHref = !user ? "/register" : user.role === "ADMIN" ? "/admin" : user.role === "READER" ? "/dashboard" : "/dashboard/articles/new";
  const actionText = !user ? "Become a contributor" : user.role === "ADMIN" ? "Open review desk" : user.role === "READER" ? "Explore your dashboard" : "Write an article";

  return <div className="page library-page">
    <section className="library-hero">
      <div className="library-hero-copy">
        <span className="eyebrow">THE ARTICLE SPOT · IDEAS IN GOOD COMPANY</span>
        <h1>Stories that make you think.</h1>
        <p>A growing collection of ideas, expertise, and perspectives from people with something to share.</p>
        <Link className="btn primary" to={actionHref}>{actionText}</Link>
      </div>
      <div className="hero-note">
        Every great article starts with one idea — and a willingness to put it into words.
        <strong>{total} {total === 1 ? "article" : "articles"} in the library</strong>
      </div>
    </section>

    <div className="library-toolbar">
      <label className="search-box">
        <span className="search-icon" aria-hidden="true">⌕</span>
        <input aria-label="Search articles" type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search by title or keyword" />
      </label>
      <select aria-label="Filter by category" value={category} onChange={event => {
        const next = new URLSearchParams(searchParams);
        if (event.target.value === "ALL") next.delete("category");
        else next.set("category", event.target.value);
        setSearchParams(next);
        setPage(1);
      }}><option value="ALL">All topics</option>{categories.map(item => <option value={item.slug} key={item._id}>{item.name}</option>)}</select>
      <span className="library-count">{loading ? "Loading library..." : `${total} ${total === 1 ? "result" : "results"}`}</span>
    </div>

    {error && <div className="error" role="alert">{error}</div>}
    {loading && <section className="card empty">Gathering the latest articles...</section>}
    {!loading && !error && articles.length === 0 && (
      <section className="card empty">{search ? "No articles match your search. Try another word." : "The library is ready for its first article. Check back soon."}</section>
    )}
    {!loading && articles.length > 0 && <div className="published">
      {articles.map(article => <article className="card publication-card" key={article._id}>
        <div className="publication-meta"><span>THE ARTICLE SPOT</span><time dateTime={article.createdAt}>{formatDate(article.createdAt)}</time></div>
        <h2><Link to={`/articles/${article.slug || article._id}`}>{article.title}</Link></h2>
        <div className="article-card-excerpt"><MarkdownContent content={article.content} /></div>
        <div className="publication-byline">By <strong>{article.author?.name || "The editorial team"}</strong></div>
        <Link className="publication-read-more" to={`/articles/${article.slug || article._id}`}>Read article <span aria-hidden="true">→</span></Link>
      </article>)}
    </div>}
    {!loading && pages > 1 && <div className="library-pagination"><button className="btn light small" type="button" disabled={page <= 1} onClick={() => setPage(current => current - 1)}>Previous</button><span>Page {page} of {pages}</span><button className="btn light small" type="button" disabled={page >= pages} onClick={() => setPage(current => current + 1)}>Next</button></div>}
  </div>;
}
