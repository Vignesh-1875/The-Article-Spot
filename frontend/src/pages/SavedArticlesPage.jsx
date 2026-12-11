import { useEffect, useMemo, useState } from "react";
import { Bookmark, FolderPlus } from "lucide-react";
import { bookmarkApi, getErrorMessage } from "../api";
import ArticleCard from "../components/ArticleCard";

export default function SavedArticlesPage() {
  const [bookmarks, setBookmarks] = useState([]);
  const [search, setSearch] = useState("");
  const [collectionFilter, setCollectionFilter] = useState("ALL");
  const [collectionDraft, setCollectionDraft] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    bookmarkApi.list()
      .then(response => { if (active) setBookmarks(response.data); })
      .catch(requestError => { if (active) setError(getErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const collections = useMemo(() => [...new Set(bookmarks.map(item => item.collection || "Saved"))].sort(), [bookmarks]);
  const filtered = bookmarks.filter(item => {
    const article = item.article;
    const query = search.trim().toLowerCase();
    const matchesText = !query || [article?.title, article?.description, article?.category, ...(article?.tags || [])]
      .some(value => String(value || "").toLowerCase().includes(query));
    return matchesText && (collectionFilter === "ALL" || item.collection === collectionFilter);
  });

  async function moveToCollection(bookmark, collection) {
    if (!collection.trim()) return;
    setError("");
    try {
      const response = await bookmarkApi.update(bookmark._id, collection.trim());
      setBookmarks(current => current.map(item => item._id === bookmark._id ? { ...item, collection: response.data.collection } : item));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  function removeBookmark(articleId) {
    setBookmarks(current => current.filter(item => String(item.article?._id) !== String(articleId)));
  }

  return <div className="dashboard-page">
    <div className="dashboard-page-heading"><div><span className="eyebrow">YOUR LIBRARY</span><h1>Saved articles</h1><p>Keep useful reads close and organize them into collections.</p></div><span className="page-count"><Bookmark size={15} /> {bookmarks.length} saved</span></div>
    {error && <div className="error" role="alert">{error}</div>}
    <section className="dashboard-panel">
      <div className="article-filters">
        <label className="dashboard-search"><input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search saved articles" aria-label="Search saved articles" /></label>
        <select value={collectionFilter} onChange={event => setCollectionFilter(event.target.value)} aria-label="Filter by collection"><option value="ALL">All collections</option>{collections.map(collection => <option key={collection} value={collection}>{collection}</option>)}</select>
      </div>
      {loading && <div className="dashboard-loading">Loading your saved articles...</div>}
      {!loading && filtered.length === 0 && <div className="dashboard-empty"><Bookmark size={24} /><strong>{search || collectionFilter !== "ALL" ? "No saved articles match these filters" : "Your reading list is empty"}</strong><span>Save articles from the library to find them here later.</span></div>}
      {!loading && filtered.length > 0 && <div className="dashboard-article-grid">
        <datalist id="saved-collection-options">{collections.map(item => <option value={item} key={item} />)}</datalist>
        {filtered.map(bookmark => <div className="saved-article-wrap" key={bookmark._id}>
          <ArticleCard article={bookmark.article} saved onBookmark={removeBookmark} />
          <div className="saved-collection-row"><label htmlFor={`collection-${bookmark._id}`}>Collection</label><input id={`collection-${bookmark._id}`} list="saved-collection-options" value={collectionDraft[bookmark._id] ?? bookmark.collection ?? "Saved"} maxLength="50" onChange={event => setCollectionDraft(current => ({ ...current, [bookmark._id]: event.target.value }))} aria-label={`Collection for ${bookmark.article.title}`} />
          <button type="button" className="icon-button" title="Save collection" aria-label="Save collection" onClick={() => moveToCollection(bookmark, collectionDraft[bookmark._id] || bookmark.collection || "Saved")}><FolderPlus size={16} /></button></div>
        </div>)}
      </div>}
    </section>
  </div>;
}
