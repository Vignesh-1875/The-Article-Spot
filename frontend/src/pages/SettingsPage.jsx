import { useEffect, useState } from "react";
import { KeyRound, Save, Shield, SlidersHorizontal } from "lucide-react";
import { Link, useOutletContext } from "react-router-dom";
import { authApi, getErrorMessage } from "../api";
import ThemeToggle from "../components/ThemeToggle";

const defaultPreferences = {
  emailNotifications: true,
  articleUpdates: true,
  commentNotifications: true,
  readingFontSize: "medium"
};

export default function SettingsPage() {
  const { theme, onToggleTheme } = useOutletContext();
  const [preferences, setPreferences] = useState(defaultPreferences);
  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [saving, setSaving] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    authApi.me().then(response => setPreferences({ ...defaultPreferences, ...(response.data.user.preferences || {}) }))
      .catch(requestError => setError(getErrorMessage(requestError)));
  }, []);

  function setPreference(name, value) {
    setPreferences(current => ({ ...current, [name]: value }));
    setMessage("");
  }

  async function savePreferences(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await authApi.preferences(preferences);
      setPreferences({ ...defaultPreferences, ...response.data.preferences });
      setMessage("Your preferences have been saved.");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  async function changePassword(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (passwords.newPassword !== passwords.confirmPassword) {
      setError("The new password and confirmation do not match.");
      return;
    }
    if (passwords.newPassword.length < 8) {
      setError("Use at least 8 characters for your new password.");
      return;
    }
    setChangingPassword(true);
    try {
      await authApi.changePassword({ currentPassword: passwords.currentPassword, newPassword: passwords.newPassword });
      setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setMessage("Your password has been updated.");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setChangingPassword(false);
    }
  }

  return <div className="dashboard-page">
    <div className="dashboard-page-heading"><div><span className="eyebrow">PREFERENCES</span><h1>Settings</h1><p>Manage your reading experience, notifications, and account security.</p></div></div>
    {error && <div className="error" role="alert">{error}</div>}
    {message && <div className="success" role="status">{message}</div>}
    <form className="dashboard-panel settings-panel" onSubmit={savePreferences}>
      <div className="panel-heading"><div><h2><SlidersHorizontal size={18} /> Reading and notifications</h2><p>Choose how The Article Spot keeps in touch and displays articles.</p></div></div>
      <div className="settings-options">
        <label className="settings-toggle"><span><strong>Email notifications</strong><small>Receive account and activity updates by email.</small></span><input type="checkbox" checked={preferences.emailNotifications} onChange={event => setPreference("emailNotifications", event.target.checked)} /></label>
        <label className="settings-toggle"><span><strong>Article updates</strong><small>Hear about new articles and publication activity.</small></span><input type="checkbox" checked={preferences.articleUpdates} onChange={event => setPreference("articleUpdates", event.target.checked)} /></label>
        <label className="settings-toggle"><span><strong>Comment notifications</strong><small>Get updates when readers comment on your stories.</small></span><input type="checkbox" checked={preferences.commentNotifications} onChange={event => setPreference("commentNotifications", event.target.checked)} /></label>
      </div>
      <label className="settings-font-select">Article text size<select value={preferences.readingFontSize} onChange={event => setPreference("readingFontSize", event.target.value)}><option value="small">Small</option><option value="medium">Medium</option><option value="large">Large</option></select></label>
      <div className="settings-theme-row"><span><strong>Appearance</strong><small>Current theme: {theme}</small></span><ThemeToggle theme={theme} onToggle={onToggleTheme} className="settings-theme-toggle" /></div>
      <button className="btn primary" type="submit" disabled={saving}>{saving ? "Saving..." : <><Save size={16} /> Save preferences</>}</button>
    </form>

    <form className="dashboard-panel settings-panel" onSubmit={changePassword}>
      <div className="panel-heading"><div><h2><KeyRound size={18} /> Password management</h2><p>Use a unique password with at least 8 characters.</p></div></div>
      <div className="settings-password-grid">
        <label>Current password<input type="password" autoComplete="current-password" required value={passwords.currentPassword} onChange={event => setPasswords(current => ({ ...current, currentPassword: event.target.value }))} /></label>
        <label>New password<input type="password" autoComplete="new-password" minLength="8" required value={passwords.newPassword} onChange={event => setPasswords(current => ({ ...current, newPassword: event.target.value }))} /></label>
        <label>Confirm new password<input type="password" autoComplete="new-password" minLength="8" required value={passwords.confirmPassword} onChange={event => setPasswords(current => ({ ...current, confirmPassword: event.target.value }))} /></label>
      </div>
      <button className="btn light" type="submit" disabled={changingPassword}>{changingPassword ? "Updating..." : "Update password"}</button>
    </form>

    <section className="dashboard-panel settings-account-row"><span className="settings-account-icon"><Shield size={18} /></span><span><strong>Account privacy and deletion</strong><small>Review your profile details or permanently remove your account.</small></span><Link className="btn light small" to="/dashboard/profile">Manage account</Link></section>
  </div>;
}
