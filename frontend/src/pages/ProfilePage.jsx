import { useEffect, useRef, useState } from "react";
import { Camera, Globe2, MapPin, Pencil, ShieldCheck, Trash2 } from "lucide-react";
import { authApi, dashboardApi, getErrorMessage } from "../api";
import { useAuth } from "../context/AuthContext";

function readAvatar(file, onLoad, setError) {
  if (!file) return;
  if (!["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type) || file.size > 2 * 1024 * 1024) {
    setError("Choose a PNG, JPEG, WebP or GIF image under 2 MB.");
    return;
  }
  const reader = new FileReader();
  reader.onload = () => onLoad(String(reader.result));
  reader.onerror = () => setError("The selected image could not be read.");
  reader.readAsDataURL(file);
}

export default function ProfilePage() {
  const { user, updateUser, logout } = useAuth();
  const [profile, setProfile] = useState(user || {});
  const [form, setForm] = useState(user || {});
  const [stats, setStats] = useState({});
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const avatarInput = useRef(null);

  useEffect(() => {
    Promise.all([authApi.me(), dashboardApi.overview()])
      .then(([profileResponse, dashboardResponse]) => {
        const nextProfile = profileResponse.data.user;
        setProfile(nextProfile);
        setForm(nextProfile);
        setStats(dashboardResponse.data.stats || {});
        updateUser(nextProfile);
      })
      .catch(requestError => setError(getErrorMessage(requestError)));
  }, [updateUser]);

  function change(event) {
    const { name, value } = event.target;
    if (name.startsWith("socialLinks.")) {
      const key = name.split(".")[1];
      setForm(current => ({ ...current, socialLinks: { ...current.socialLinks, [key]: value } }));
    } else {
      setForm(current => ({ ...current, [name]: value }));
    }
  }

  async function saveProfile(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await authApi.updateProfile(form);
      setProfile(response.data.user);
      setForm(response.data.user);
      updateUser(response.data.user);
      setEditing(false);
      setMessage("Your profile has been updated.");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function deleteAccount(event) {
    event.preventDefault();
    if (!window.confirm("Permanently delete your account and its associated articles, bookmarks, and reading history?")) return;
    setBusy(true);
    setError("");
    try {
      await authApi.deleteAccount({ password: deletePassword });
      logout();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
      setDeleting(false);
      setDeletePassword("");
    }
  }

  const memberSince = profile.createdAt ? new Date(profile.createdAt).toLocaleDateString(undefined, { month: "long", year: "numeric" }) : "Member";

  return <div className="dashboard-page">
    <div className="dashboard-page-heading">
      <div><span className="eyebrow">YOUR ACCOUNT</span><h1>My profile</h1><p>Tell the community who you are and what you care about.</p></div>
      {!editing && <button className="btn primary" type="button" onClick={() => setEditing(true)}><Pencil size={16} /> Edit profile</button>}
    </div>
    {error && <div className="error" role="alert">{error}</div>}
    {message && <div className="success" role="status">{message}</div>}

    <section className="profile-hero-card dashboard-panel">
      <div className="profile-hero-main">
        <span className="profile-avatar profile-avatar-xl">{profile.avatar ? <img src={profile.avatar} alt={`${profile.name} profile`} /> : String(profile.name || "U").slice(0, 1).toUpperCase()}</span>
        <div><div className="profile-name-row"><h2>{profile.name || "Your name"}</h2><span className="role">{profile.role === "AUTHOR" || profile.role === "CONTRIBUTOR" ? "AUTHOR" : profile.role}</span></div>
          <p className="profile-headline">{profile.headline || "Add a headline to introduce yourself."}</p>
          <span className="profile-username">{profile.username ? `@${profile.username}` : "Username not set"} · Joined {memberSince}</span>
        </div>
      </div>
      <p className="profile-bio">{profile.bio || "Add a short bio to tell readers about your background and interests."}</p>
      <div className="profile-meta-links">
        {profile.location && <span><MapPin size={15} />{profile.location}</span>}
        {profile.website && <a href={profile.website} target="_blank" rel="noreferrer"><Globe2 size={15} />Portfolio</a>}
      </div>
      <div className="profile-stat-strip"><span><strong>{stats.totalPublished || 0}</strong> published</span><span><strong>{stats.totalSaved || 0}</strong> saved</span><span><strong>{stats.totalRead || 0}</strong> read</span></div>
    </section>

    {editing && <form className="dashboard-panel profile-edit-form" onSubmit={saveProfile}>
      <div className="panel-heading"><div><h2>Edit profile details</h2><p>Fields marked with * are required.</p></div></div>
      <div className="avatar-edit-row">
        <span className="profile-avatar profile-avatar-lg">{form.avatar ? <img src={form.avatar} alt="" /> : String(form.name || "U").slice(0, 1).toUpperCase()}</span>
        <div><button className="btn light small" type="button" onClick={() => avatarInput.current?.click()}><Camera size={15} /> Change photo</button><input ref={avatarInput} className="visually-hidden" type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={event => readAvatar(event.target.files?.[0], avatar => setForm(current => ({ ...current, avatar })), setError)} /><small>PNG, JPEG, WebP or GIF · max 2 MB</small></div>
      </div>
      <div className="profile-form-grid">
        <label>Full name *<input name="name" value={form.name || ""} onChange={change} maxLength="100" required /></label>
        <label>Username<input name="username" value={form.username || ""} onChange={change} minLength="3" maxLength="30" placeholder="your-name" /></label>
        <label>Email address *<input name="email" type="email" value={form.email || ""} onChange={change} required /></label>
        <label>Profile headline<input name="headline" value={form.headline || ""} onChange={change} maxLength="120" placeholder="e.g. Frontend engineer and open-source contributor" /></label>
        <label>Location<input name="location" value={form.location || ""} onChange={change} maxLength="100" placeholder="City, country" /></label>
        <label>Website or portfolio<input name="website" type="url" value={form.website || ""} onChange={change} placeholder="https://example.com" /></label>
        <label className="profile-form-wide">Biography<textarea name="bio" rows="4" value={form.bio || ""} onChange={change} maxLength="1000" placeholder="A few lines about your experience and interests" /></label>
        <label>GitHub<input name="socialLinks.github" type="url" value={form.socialLinks?.github || ""} onChange={change} placeholder="https://github.com/username" /></label>
        <label>LinkedIn<input name="socialLinks.linkedin" type="url" value={form.socialLinks?.linkedin || ""} onChange={change} placeholder="https://linkedin.com/in/username" /></label>
        <label>X / Twitter<input name="socialLinks.x" type="url" value={form.socialLinks?.x || ""} onChange={change} placeholder="https://x.com/username" /></label>
      </div>
      <div className="form-actions"><button className="btn primary" type="submit" disabled={busy}>{busy ? "Saving..." : "Save changes"}</button><button className="btn light" type="button" onClick={() => { setForm(profile); setEditing(false); setError(""); }}>Cancel</button></div>
    </form>}

    <section className="dashboard-panel profile-security-panel">
      <div><span className="security-icon"><ShieldCheck size={18} /></span><span><strong>Account and privacy</strong><small>Your profile information is managed securely.</small></span></div>
      <button className="btn danger small" type="button" onClick={() => setDeleting(true)}><Trash2 size={15} /> Delete account</button>
    </section>

    {deleting && <div className="modal-backdrop" role="presentation">
      <form className="confirm-modal" onSubmit={deleteAccount} role="dialog" aria-modal="true" aria-labelledby="delete-account-heading">
        <h2 id="delete-account-heading">Delete your account?</h2>
        <p>This permanently removes your account and associated content. Enter your password to continue.</p>
        <label>Current password<input type="password" value={deletePassword} onChange={event => setDeletePassword(event.target.value)} required autoComplete="current-password" /></label>
        <div className="form-actions"><button className="btn danger" type="submit" disabled={busy}>{busy ? "Deleting..." : "Delete permanently"}</button><button className="btn light" type="button" onClick={() => setDeleting(false)}>Cancel</button></div>
      </form>
    </div>}
  </div>;
}
