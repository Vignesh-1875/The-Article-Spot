import { useEffect, useState } from "react";
import { Check, Sparkles } from "lucide-react";
import { categoryApi, getErrorMessage, interestApi, recommendationApi } from "../api";
import ArticleCard from "../components/ArticleCard";

function RecommendationSection({ title, description, articles }) {
  return <section className="dashboard-panel recommendation-section">
    <div className="panel-heading"><div><h2>{title}</h2><p>{description}</p></div></div>
    {articles.length ? <div className="dashboard-article-grid">{articles.map(article => <ArticleCard key={article._id} article={article} />)}</div>
      : <p className="panel-empty">No articles in this section yet. New reads will appear as the library grows.</p>}
  </section>;
}

export default function RecommendationsPage() {
  const [categories, setCategories] = useState([]);
  const [selected, setSelected] = useState([]);
  const [recommendations, setRecommendations] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  async function loadRecommendations() {
    const response = await recommendationApi.list({ limit: 6 });
    setRecommendations(response.data);
  }

  useEffect(() => {
    Promise.all([categoryApi.list(), interestApi.list(), recommendationApi.list({ limit: 6 })])
      .then(([categoryResponse, interestResponse, recommendationResponse]) => {
        setCategories(categoryResponse.data);
        setSelected(interestResponse.data);
        setRecommendations(recommendationResponse.data);
      })
      .catch(requestError => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false));
  }, []);

  function toggleInterest(slug) {
    setError("");
    setSelected(current => {
      if (current.includes(slug)) return current.filter(item => item !== slug);
      if (current.length >= 10) {
        setError("Choose no more than 10 interests.");
        return current;
      }
      return [...current, slug];
    });
  }

  async function saveInterests() {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await interestApi.update(selected);
      await loadRecommendations();
      setMessage("Your interests and recommendations are updated.");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  return <div className="dashboard-page">
    <div className="dashboard-page-heading"><div><span className="eyebrow">PERSONALIZED DISCOVERY</span><h1>Made for your curiosity.</h1><p>Recommendations are ranked using your interests, reading history, saved topics, popularity, and recency.</p></div><span className="page-count"><Sparkles size={16} /> For you</span></div>
    {error && <div className="error" role="alert">{error}</div>}
    {message && <div className="success" role="status">{message}</div>}
    <section className="dashboard-panel interests-panel">
      <div className="panel-heading"><div><h2>Choose your interests</h2><p>Select up to 10 technology topics to personalize your feed.</p></div><button className="btn primary small" type="button" disabled={saving || selected.length > 10} onClick={saveInterests}>{saving ? "Updating..." : <><Check size={15} /> Save interests</>}</button></div>
      {loading ? <div className="dashboard-loading">Finding topics for you...</div> : <div className="interest-options">{categories.map(category => <label className={`interest-option ${selected.includes(category.slug) ? "selected" : ""}`} key={category._id}>
        <input type="checkbox" checked={selected.includes(category.slug)} onChange={() => toggleInterest(category.slug)} />
        <span>{category.name}</span>
      </label>)}</div>}
      {selected.length > 10 && <p className="field-error">Choose no more than 10 interests.</p>}
    </section>
    {!loading && recommendations && <>
      <RecommendationSection title="Recommended for you" description="A ranked mix of new, relevant, and popular technology reads." articles={recommendations.recommended || []} />
      <RecommendationSection title="Because you read" description="More in categories you’ve explored before." articles={recommendations.becauseYouRead || []} />
      <RecommendationSection title="Popular in your interests" description="Well-read stories from the topics you selected." articles={recommendations.popularInInterests || []} />
      <RecommendationSection title="Trending articles" description="Popular with readers across the community." articles={recommendations.trending || []} />
      <RecommendationSection title="Recently published" description="The latest approved stories in the library." articles={recommendations.recentlyPublished || []} />
    </>}
  </div>;
}
