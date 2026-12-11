import { useEffect, useRef, useState } from "react";
import { articleApi, getErrorMessage } from "../api";
import { useAuth } from "../context/AuthContext";
import MarkdownContent from "../components/MarkdownContent";
import StatusBadge from "../components/StatusBadge";

const emptyForm = { title: "", content: "" };

function readDraft(key) {
  try {
    const saved = localStorage.getItem(key);
    if (!saved) return { form: emptyForm, message: "No saved draft", error: "" };
    const parsed = JSON.parse(saved);
    return {
      form: {
        title: typeof parsed.title === "string" ? parsed.title : "",
        content: typeof parsed.content === "string" ? parsed.content : ""
      },
      message: "Draft restored",
      error: ""
    };
  } catch (draftError) {
    return {
      form: emptyForm,
      message: "Draft unavailable",
      error: `Could not restore your local draft: ${getErrorMessage(draftError)}`
    };
  }
}

export default function ContributorDashboard() {
  const { user } = useAuth();
  const draftKey = `article-spot:draft:${user?.id || user?.email || "contributor"}`;
  const [initialDraft] = useState(() => readDraft(draftKey));
  const [articles, setArticles] = useState([]);
  const [form, setForm] = useState(initialDraft.form);
  const [error, setError] = useState(initialDraft.error);
  const [message, setMessage] = useState("");
  const [saveState, setSaveState] = useState(initialDraft.message);
  const [draftEnabled, setDraftEnabled] = useState(true);
  const [mode, setMode] = useState("write");
  const [busy, setBusy] = useState(false);
  const textareaRef = useRef(null);

  async function load() {
    try {
      const response = await articleApi.mine();
      const data = response.data;
      setArticles(Array.isArray(data) ? data : data.articles || []);
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    }
  }

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (!draftEnabled) return undefined;
    const timeout = setTimeout(() => {
      try {
        localStorage.setItem(draftKey, JSON.stringify(form));
        setSaveState("Saved in this browser");
      } catch (draftError) {
        setError(`Could not save your local draft: ${getErrorMessage(draftError)}`);
        setSaveState("Draft not saved");
      }
    }, 500);
    return () => clearTimeout(timeout);
  }, [draftKey, draftEnabled, form]);

  function updateForm(nextForm) {
    setForm(nextForm);
    setDraftEnabled(true);
    setMessage("");
  }

  function formatContent(action) {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const value = form.content;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = value.slice(start, end);
    let updated = value;
    let selectionStart = start;
    let selectionEnd = start;

    const wrappers = {
      bold: ["**", "**", "bold text"],
      italic: ["*", "*", "italic text"],
      link: ["[", "](https://example.com)", "link text"]
    };

    if (wrappers[action]) {
      const [prefix, suffix, placeholder] = wrappers[action];
      const text = selected || placeholder;
      const leadingSpace = !selected && start > 0 && !/\s/.test(value[start - 1]) ? " " : "";
      const trailingSpace = !selected && end < value.length && !/\s/.test(value[end]) ? " " : "";
      updated = value.slice(0, start) + leadingSpace + prefix + text + suffix + trailingSpace + value.slice(end);
      selectionStart = start + leadingSpace.length + prefix.length;
      selectionEnd = selectionStart + text.length;
    } else {
      const prefixes = { heading: "## ", quote: "> ", bullet: "- ", numbered: "1. " };
      const prefix = prefixes[action];
      if (selected) {
        const lineStart = value.lastIndexOf("\n", start - 1) + 1;
        const nextLineBreak = value.indexOf("\n", end);
        const lineEnd = nextLineBreak === -1 ? value.length : nextLineBreak;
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

    updateForm({ ...form, content: updated });
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(selectionStart, selectionEnd);
    });
  }

  function handleEditorKeyDown(event) {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "b") {
      event.preventDefault();
      formatContent("bold");
    } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "i") {
      event.preventDefault();
      formatContent("italic");
    }
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    try {
      await articleApi.create(form);
      setDraftEnabled(false);
      setForm(emptyForm);
      setSaveState("Submitted");
      setMessage("Your article has been sent for editorial review.");
      try {
        localStorage.removeItem(draftKey);
      } catch (draftError) {
        setError(`Your article was submitted, but the local draft could not be removed: ${getErrorMessage(draftError)}`);
      }
      await load();
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    } finally {
      setBusy(false);
    }
  }

  function clearDraft() {
    setError("");
    try {
      localStorage.removeItem(draftKey);
      setDraftEnabled(false);
      setForm(emptyForm);
      setSaveState("Draft cleared");
      setMessage("Your local draft was cleared.");
    } catch (draftError) {
      setError(`Could not clear your local draft: ${getErrorMessage(draftError)}`);
    }
  }

  const wordCount = (form.content.trim().match(/\S+/g) || []).length;
  const readingMinutes = Math.ceil(wordCount / 200);

  return <div className="page">
    <div className="heading">
      <div>
        <span className="eyebrow">WRITER'S STUDIO</span>
        <h1>Make room for your ideas.</h1>
        <p className="muted">Write, shape, and preview your article before sending it to the editors.</p>
      </div>
      <span className="role">CONTRIBUTOR</span>
    </div>

    {error && <div className="error" role="alert">{error}</div>}
    {message && <div className="success" role="status">{message}</div>}

    <div className="columns">
      <section className="card editor-card">
        <div className="editor-card-heading">
          <div className="row">
            <div><span className="eyebrow">NEW STORY</span><h2 style={{ marginTop: 6 }}>Article editor</h2></div>
            <span className="draft-state" aria-live="polite">{saveState}</span>
          </div>
          <p className="muted">Your work is saved to this browser while you write.</p>
        </div>

        <form className="form" onSubmit={submit}>
          <label>
            <span className="editor-label-row"><span>Article title</span><span className="title-counter">{form.title.length}/200</span></span>
            <input className="title-input" maxLength="200" value={form.title} onChange={event => updateForm({ ...form, title: event.target.value })} placeholder="Give your story a clear title" required />
          </label>

          <div className="editor-field">
            <span className="editor-label-row">
              <span>Article content</span>
              <span className="title-counter">{wordCount} words · {readingMinutes} min read</span>
            </span>
            <div className="editor-controls" aria-label="Article editor controls">
              <div className="toolbar-group" aria-label="Formatting tools">
                <button type="button" className="editor-tool" title="Bold (Ctrl+B)" aria-label="Bold" onMouseDown={event => event.preventDefault()} onClick={() => formatContent("bold")}><strong>B</strong></button>
                <button type="button" className="editor-tool" title="Italic (Ctrl+I)" aria-label="Italic" onMouseDown={event => event.preventDefault()} onClick={() => formatContent("italic")}><em>I</em></button>
                <span className="toolbar-divider" />
                <button type="button" className="editor-tool" title="Heading" aria-label="Insert heading" onMouseDown={event => event.preventDefault()} onClick={() => formatContent("heading")}>H2</button>
                <button type="button" className="editor-tool" title="Quote" aria-label="Insert quote" onMouseDown={event => event.preventDefault()} onClick={() => formatContent("quote")}>❝</button>
                <button type="button" className="editor-tool" title="Bulleted list" aria-label="Insert bulleted list" onMouseDown={event => event.preventDefault()} onClick={() => formatContent("bullet")}>• List</button>
                <button type="button" className="editor-tool" title="Numbered list" aria-label="Insert numbered list" onMouseDown={event => event.preventDefault()} onClick={() => formatContent("numbered")}>1. List</button>
                <button type="button" className="editor-tool" title="Link" aria-label="Insert link" onMouseDown={event => event.preventDefault()} onClick={() => formatContent("link")}>Link</button>
              </div>
              <div className="mode-tabs" role="tablist" aria-label="Editor mode">
                <button type="button" role="tab" aria-selected={mode === "write"} className={`mode-tab ${mode === "write" ? "active" : ""}`} onClick={() => setMode("write")}>Write</button>
                <button type="button" role="tab" aria-selected={mode === "preview"} className={`mode-tab ${mode === "preview" ? "active" : ""}`} onClick={() => setMode("preview")}>Preview</button>
              </div>
            </div>
            {mode === "write"
              ? <textarea ref={textareaRef} aria-label="Article content" className="editor-textarea" rows="13" value={form.content} onChange={event => updateForm({ ...form, content: event.target.value })} onKeyDown={handleEditorKeyDown} placeholder="Start with the main idea. Use the toolbar to add structure and emphasis..." required />
              : <div className="editor-preview" role="tabpanel">{form.content.trim() ? <MarkdownContent content={form.content} /> : <p className="editor-preview-placeholder">Your formatted article preview will appear here.</p>}</div>}
            <div className="editor-footer"><span className="editor-footnote">Formatting appears in your preview and published article.</span><span className="editor-footnote">Autosaves as you write</span></div>
          </div>

          <div className="editor-actions">
            <button type="submit" className="btn primary" disabled={busy || !form.title.trim() || !form.content.trim()}>{busy ? "Sending..." : "Submit for review"}</button>
            <button type="button" className="btn light" onClick={clearDraft}>Clear draft</button>
          </div>
        </form>

        <div className="editor-help">
          <h3>A few useful shortcuts</h3>
          <p><kbd>Ctrl</kbd> + <kbd>B</kbd> bold · <kbd>Ctrl</kbd> + <kbd>I</kbd> italic · Select text before using a formatting tool.</p>
        </div>
      </section>

      <section className="card">
        <div className="row submission-heading">
          <div><span className="eyebrow">YOUR WORK</span><h2 style={{ marginTop: 6 }}>My submissions</h2></div>
          <button className="btn light small" onClick={load}>Refresh</button>
        </div>
        <p className="muted">Follow each article from review to publication.</p>
        <div className="submission-list">
          {articles.length === 0
            ? <p className="empty">Your submitted articles will appear here.</p>
            : articles.map(article => <article className="article-row" key={article._id}>
              <div>
                <b>{article.title}</b>
                <div className="submission-excerpt"><MarkdownContent content={article.content} /></div>
              </div>
              <StatusBadge status={article.status} />
            </article>)}
        </div>
      </section>
    </div>
  </div>;
}
