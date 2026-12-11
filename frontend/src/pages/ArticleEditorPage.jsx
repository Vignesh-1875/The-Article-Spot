import { useEffect, useRef, useState } from "react";
import {
  Bold, Code2, Heading1, Heading2, Heading3, ImagePlus, Italic, Link2,
  List, ListOrdered, Quote, Redo2, Table2, Undo2
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { articleApi, categoryApi, getErrorMessage } from "../api";
import MarkdownContent from "../components/MarkdownContent";

const initialForm = {
  title: "", subtitle: "", description: "", content: "", category: "",
  tags: "", coverImage: "", seoTitle: "", seoDescription: "", featured: false
};

function slugFromTitle(value) {
  return value.toLowerCase().trim().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function imageToDataUrl(file, setError, onLoad) {
  if (!file) return;
  if (!["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type)) {
    setError("Choose a PNG, JPEG, WebP or GIF image.");
    return;
  }
  if (file.size > 2 * 1024 * 1024) {
    setError("Images must be 2 MB or smaller.");
    return;
  }
  const reader = new FileReader();
  reader.onload = () => onLoad(String(reader.result));
  reader.onerror = () => setError("The selected image could not be read.");
  reader.readAsDataURL(file);
}

export default function ArticleEditorPage() {
  const { articleId } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [categories, setCategories] = useState([]);
  const [scheduledFor, setScheduledFor] = useState("");
  const [mode, setMode] = useState("write");
  const [loading, setLoading] = useState(Boolean(articleId));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [undoCount, setUndoCount] = useState(0);
  const [redoCount, setRedoCount] = useState(0);
  const editorRef = useRef(null);
  const coverInputRef = useRef(null);
  const inlineImageInputRef = useRef(null);
  const undoStack = useRef([]);
  const redoStack = useRef([]);

  useEffect(() => {
    categoryApi.list().then(response => {
      setCategories(response.data);
      if (!articleId && response.data.length) setForm(current => ({ ...current, category: response.data[0].slug }));
    }).catch(requestError => setError(getErrorMessage(requestError)));
  }, [articleId]);

  useEffect(() => {
    if (!articleId) return;
    articleApi.edit(articleId)
      .then(response => {
        const article = response.data;
        setForm({
          title: article.title || "",
          subtitle: article.subtitle || "",
          description: article.description || "",
          content: article.content || "",
          category: article.category || "",
          tags: (article.tags || []).join(", "),
          coverImage: article.coverImage || "",
          seoTitle: article.seoTitle || "",
          seoDescription: article.seoDescription || "",
          featured: Boolean(article.featured)
        });
        if (article.publishAt) setScheduledFor(new Date(article.publishAt).toISOString().slice(0, 16));
      })
      .catch(requestError => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false));
  }, [articleId]);

  function setField(event) {
    const { name, value, checked, type } = event.target;
    setForm(current => ({ ...current, [name]: type === "checkbox" ? checked : value }));
    setMessage("");
  }

  function updateContent(nextContent) {
    if (nextContent === form.content) return;
    undoStack.current.push(form.content);
    if (undoStack.current.length > 100) undoStack.current.shift();
    setUndoCount(undoStack.current.length);
    redoStack.current = [];
    setRedoCount(0);
    setForm(current => ({ ...current, content: nextContent }));
    setMessage("");
  }

  function formatContent(action) {
    const editor = editorRef.current;
    if (!editor) return;
    const value = form.content;
    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    const selected = value.slice(start, end);
    let updated = value;
    let selectionStart = start;
    let selectionEnd = start;
    const wrappers = {
      bold: ["**", "**", "bold text"],
      italic: ["*", "*", "italic text"],
      link: ["[", "](https://example.com)", "link text"],
      code: ["```\n", "\n```", "code here"]
    };

    if (action === "table") {
      const snippet = "\n| Header | Header |\n| --- | --- |\n| Cell | Cell |\n";
      updated = value.slice(0, start) + snippet + value.slice(end);
      selectionStart = selectionEnd = start + snippet.length;
    } else if (wrappers[action]) {
      const [prefix, suffix, placeholder] = wrappers[action];
      const text = selected || placeholder;
      const spacer = !selected && start > 0 && !/\s/.test(value[start - 1]) ? " " : "";
      updated = value.slice(0, start) + spacer + prefix + text + suffix + value.slice(end);
      selectionStart = start + spacer.length + prefix.length;
      selectionEnd = selectionStart + text.length;
    } else {
      const prefixes = {
        h1: "# ", h2: "## ", h3: "### ", quote: "> ", bullet: "- ", numbered: "1. "
      };
      const prefix = prefixes[action];
      if (selected) {
        const lineStart = value.lastIndexOf("\n", start - 1) + 1;
        const lineBreak = value.indexOf("\n", end);
        const lineEnd = lineBreak === -1 ? value.length : lineBreak;
        const text = value.slice(lineStart, lineEnd).split("\n").map(line => `${prefix}${line}`).join("\n");
        updated = value.slice(0, lineStart) + text + value.slice(lineEnd);
        selectionStart = lineStart;
        selectionEnd = lineStart + text.length;
      } else {
        const lineStart = value.lastIndexOf("\n", start - 1) + 1;
        updated = value.slice(0, lineStart) + prefix + value.slice(lineStart);
        selectionStart = start + prefix.length;
        selectionEnd = selectionStart;
      }
    }

    updateContent(updated);
    requestAnimationFrame(() => {
      editor.focus();
      editor.setSelectionRange(selectionStart, selectionEnd);
    });
  }

  function undo() {
    const previous = undoStack.current.pop();
    if (previous === undefined) return;
    redoStack.current.push(form.content);
    setRedoCount(redoStack.current.length);
    setUndoCount(undoStack.current.length);
    setForm(current => ({ ...current, content: previous }));
  }

  function redo() {
    const next = redoStack.current.pop();
    if (next === undefined) return;
    undoStack.current.push(form.content);
    setUndoCount(undoStack.current.length);
    setRedoCount(redoStack.current.length);
    setForm(current => ({ ...current, content: next }));
  }

  function handleInlineImage(file) {
    imageToDataUrl(file, setError, dataUrl => {
      const imageMarkdown = `![Article image](${dataUrl})`;
      const editor = editorRef.current;
      const start = editor?.selectionStart ?? form.content.length;
      const end = editor?.selectionEnd ?? start;
      const next = `${form.content.slice(0, start)}${imageMarkdown}${form.content.slice(end)}`;
      updateContent(next);
      setError("");
    });
  }

  async function saveArticle(status) {
    setError("");
    setMessage("");
    if (status !== "DRAFT" && (!form.title.trim() || !form.content.trim())) {
      setError("Add an article title and content before submitting or publishing.");
      return;
    }
    if (status === "APPROVED" && !window.confirm("Publish this article now? It will be visible in the public library.")) return;
    if (status === "SCHEDULED" && (!scheduledFor || new Date(scheduledFor) <= new Date())) {
      setError("Choose a future date and time for publication.");
      return;
    }

    setBusy(true);
    try {
      const payload = {
        ...form,
        tags: form.tags.split(",").map(tag => tag.trim()).filter(Boolean),
        status,
        publishAt: status === "SCHEDULED" ? new Date(scheduledFor).toISOString() : null
      };
      const response = articleId
        ? await articleApi.update(articleId, payload)
        : await articleApi.create(payload);
      const article = response.data.article || response.data;
      setMessage(status === "DRAFT" ? "Draft saved." : status === "PENDING" ? "Submitted for editorial review." : status === "SCHEDULED" ? "Article scheduled." : "Article published.");
      if (!articleId) navigate(`/dashboard/articles/${article._id}/edit`, { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  const slug = slugFromTitle(form.title);
  if (loading) return <div className="dashboard-loading">Loading article editor...</div>;

  return <div className="dashboard-page">
    <div className="dashboard-page-heading">
      <div><span className="eyebrow">{articleId ? "EDIT ARTICLE" : "AUTHOR STUDIO"}</span><h1>{articleId ? "Refine your story." : "Create an article."}</h1><p>Shape a clear, useful article for The Article Spot community.</p></div>
      <Link className="btn light" to="/dashboard/articles">Cancel</Link>
    </div>
    {error && <div className="error" role="alert">{error}</div>}
    {message && <div className="success" role="status">{message}</div>}

    <div className="article-editor-layout">
      <section className="dashboard-panel article-editor-panel">
        <label>Article title<input name="title" value={form.title} onChange={setField} maxLength="200" placeholder="A clear, specific title" /></label>
        <div className="editor-slug"><span>URL slug</span><code>{slug || "your-article-title"}</code></div>
        <label>Subtitle<input name="subtitle" value={form.subtitle} onChange={setField} maxLength="240" placeholder="Optional supporting line" /></label>
        <label>Short description<textarea name="description" rows="2" value={form.description} onChange={setField} maxLength="500" placeholder="A short summary for article cards and search results" /></label>

        <div className="editor-toolbar" role="toolbar" aria-label="Article formatting">
          <button type="button" className="editor-tool" title="Bold" aria-label="Bold" onMouseDown={event => event.preventDefault()} onClick={() => formatContent("bold")}><Bold size={16} /></button>
          <button type="button" className="editor-tool" title="Italic" aria-label="Italic" onMouseDown={event => event.preventDefault()} onClick={() => formatContent("italic")}><Italic size={16} /></button>
          <span className="toolbar-divider" />
          <button type="button" className="editor-tool" title="Heading 1" aria-label="Heading 1" onMouseDown={event => event.preventDefault()} onClick={() => formatContent("h1")}><Heading1 size={17} /></button>
          <button type="button" className="editor-tool" title="Heading 2" aria-label="Heading 2" onMouseDown={event => event.preventDefault()} onClick={() => formatContent("h2")}><Heading2 size={17} /></button>
          <button type="button" className="editor-tool" title="Heading 3" aria-label="Heading 3" onMouseDown={event => event.preventDefault()} onClick={() => formatContent("h3")}><Heading3 size={17} /></button>
          <button type="button" className="editor-tool" title="Quote" aria-label="Quote" onMouseDown={event => event.preventDefault()} onClick={() => formatContent("quote")}><Quote size={16} /></button>
          <button type="button" className="editor-tool" title="Bulleted list" aria-label="Bulleted list" onMouseDown={event => event.preventDefault()} onClick={() => formatContent("bullet")}><List size={17} /></button>
          <button type="button" className="editor-tool" title="Numbered list" aria-label="Numbered list" onMouseDown={event => event.preventDefault()} onClick={() => formatContent("numbered")}><ListOrdered size={17} /></button>
          <button type="button" className="editor-tool" title="Insert link" aria-label="Insert link" onMouseDown={event => event.preventDefault()} onClick={() => formatContent("link")}><Link2 size={16} /></button>
          <button type="button" className="editor-tool" title="Code block" aria-label="Code block" onMouseDown={event => event.preventDefault()} onClick={() => formatContent("code")}><Code2 size={16} /></button>
          <button type="button" className="editor-tool" title="Insert table" aria-label="Insert table" onMouseDown={event => event.preventDefault()} onClick={() => formatContent("table")}><Table2 size={16} /></button>
          <button type="button" className="editor-tool" title="Insert image" aria-label="Insert image" onMouseDown={event => event.preventDefault()} onClick={() => inlineImageInputRef.current?.click()}><ImagePlus size={16} /></button>
          <input ref={inlineImageInputRef} className="visually-hidden" type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={event => { handleInlineImage(event.target.files?.[0]); event.target.value = ""; }} />
          <span className="toolbar-divider" />
          <button type="button" className="editor-tool" title="Undo" aria-label="Undo" disabled={!undoCount} onClick={undo}><Undo2 size={16} /></button>
          <button type="button" className="editor-tool" title="Redo" aria-label="Redo" disabled={!redoCount} onClick={redo}><Redo2 size={16} /></button>
          <div className="mode-tabs"><button type="button" className={`mode-tab ${mode === "write" ? "active" : ""}`} onClick={() => setMode("write")}>Write</button><button type="button" className={`mode-tab ${mode === "preview" ? "active" : ""}`} onClick={() => setMode("preview")}>Preview</button></div>
        </div>
        {mode === "write"
          ? <textarea ref={editorRef} className="article-body-editor" aria-label="Article body" rows="18" value={form.content} onChange={event => updateContent(event.target.value)} placeholder="Write your article here. Use headings and lists to make it easy to scan." />
          : <div className="article-body-preview">{form.content ? <MarkdownContent content={form.content} /> : <p className="muted">Preview your article as you write.</p>}</div>}
        <div className="editor-char-count">{form.content.trim().split(/\s+/).filter(Boolean).length} words · formatting is saved as Markdown</div>

        <div className="article-editor-fields">
          <label>Category<select name="category" value={form.category} onChange={setField} required><option value="">Select a category</option>{categories.map(category => <option value={category.slug} key={category._id}>{category.name}</option>)}</select></label>
          <label>Tags<input name="tags" value={form.tags} onChange={setField} placeholder="react, cloud, engineering" /><small>Separate tags with commas.</small></label>
          <label className="image-upload-label">Featured image<input ref={coverInputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={event => imageToDataUrl(event.target.files?.[0], setError, dataUrl => setForm(current => ({ ...current, coverImage: dataUrl })))} /><small>PNG, JPEG, WebP or GIF. Maximum 2 MB.</small></label>
          {form.coverImage && <div className="cover-preview"><img src={form.coverImage} alt="Article cover preview" /><button className="btn light small" type="button" onClick={() => setForm(current => ({ ...current, coverImage: "" }))}>Remove image</button></div>}
        </div>
      </section>

      <aside className="article-publish-panel">
        <section className="dashboard-panel">
          <div className="panel-heading"><div><h2>Publish settings</h2><p>Choose when your article goes live.</p></div></div>
          <label className="featured-toggle"><input type="checkbox" name="featured" checked={form.featured} onChange={setField} /><span>Feature this article</span></label>
          <label>Schedule for<input type="datetime-local" value={scheduledFor} onChange={event => setScheduledFor(event.target.value)} /></label>
          <div className="publish-actions">
            <button type="button" className="btn light" disabled={busy} onClick={() => saveArticle("DRAFT")}>{busy ? "Saving..." : "Save as draft"}</button>
            <button type="button" className="btn light" disabled={busy} onClick={() => saveArticle("PENDING")}>Submit for review</button>
            <button type="button" className="btn light" disabled={busy || !scheduledFor} onClick={() => saveArticle("SCHEDULED")}>Schedule publication</button>
            <button type="button" className="btn primary" disabled={busy} onClick={() => saveArticle("APPROVED")}>{busy ? "Publishing..." : "Publish article"}</button>
          </div>
          <p className="muted">Published articles are visible to everyone. Drafts remain private to your account.</p>
        </section>
        <section className="dashboard-panel">
          <div className="panel-heading"><div><h2>Search preview</h2><p>Metadata shown in search results.</p></div></div>
          <label>SEO title<input name="seoTitle" value={form.seoTitle} onChange={setField} maxLength="70" placeholder={form.title || "Search title"} /></label>
          <label>SEO description<textarea name="seoDescription" value={form.seoDescription} onChange={setField} maxLength="170" rows="3" placeholder={form.description || "A concise search description"} /></label>
          <div className="seo-counter">{form.seoTitle.length}/70 · {form.seoDescription.length}/170</div>
          <div className="article-author-preview"><span className="mini-avatar">{String(form.title || "A").slice(0, 1).toUpperCase()}</span><span><strong>{form.title || "Your article title"}</strong><small>By {articleId ? "You" : "Your profile"} · {form.category || "Technology"}</small></span></div>
        </section>
      </aside>
    </div>
  </div>;
}
