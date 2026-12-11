import { useEffect, useState } from "react";
import { Plus, Save, Trash2, Users } from "lucide-react";
import { authApi, categoryApi, getErrorMessage, userAdminApi } from "../api";

const roles = ["READER", "AUTHOR", "ADMIN"];

export default function AdminManagementPage() {
  const [users, setUsers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [currentUserId, setCurrentUserId] = useState("");
  const [newCategory, setNewCategory] = useState({ name: "", description: "" });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    Promise.all([authApi.me(), userAdminApi.list(), categoryApi.list()])
      .then(([meResponse, userResponse, categoryResponse]) => {
        setCurrentUserId(String(meResponse.data.user._id || meResponse.data.user.id));
        setUsers(userResponse.data);
        setCategories(categoryResponse.data);
      })
      .catch(requestError => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false));
  }, []);

  async function updateRole(target, role) {
    setBusy(target._id);
    setError("");
    setMessage("");
    try {
      const response = await userAdminApi.updateRole(target._id, role);
      setUsers(current => current.map(item => item._id === target._id ? response.data.user : item));
      setMessage(`Updated ${target.name} to ${role.toLowerCase()}.`);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy("");
    }
  }

  async function deleteUser(target) {
    if (!window.confirm(`Permanently delete ${target.name} and their articles and activity?`)) return;
    setBusy(target._id);
    setError("");
    setMessage("");
    try {
      await userAdminApi.remove(target._id);
      setUsers(current => current.filter(item => item._id !== target._id));
      setMessage(`${target.name} and their associated content were deleted.`);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy("");
    }
  }

  async function addCategory(event) {
    event.preventDefault();
    setBusy("new-category");
    setError("");
    setMessage("");
    try {
      const response = await categoryApi.create(newCategory);
      setCategories(current => [...current, response.data].sort((a, b) => a.name.localeCompare(b.name)));
      setNewCategory({ name: "", description: "" });
      setMessage("Technology category created.");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy("");
    }
  }

  async function updateCategory(category) {
    setBusy(category._id);
    setError("");
    setMessage("");
    try {
      const response = await categoryApi.update(category._id, { name: category.name, description: category.description });
      setCategories(current => current.map(item => item._id === category._id ? response.data : item).sort((a, b) => a.name.localeCompare(b.name)));
      setMessage(`Saved category “${response.data.name}”.`);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy("");
    }
  }

  async function deleteCategory(category) {
    if (!window.confirm(`Delete the “${category.name}” category? It cannot be removed while it contains articles.`)) return;
    setBusy(category._id);
    setError("");
    setMessage("");
    try {
      await categoryApi.remove(category._id);
      setCategories(current => current.filter(item => item._id !== category._id));
      setMessage(`Deleted category “${category.name}”.`);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy("");
    }
  }

  function updateCategoryField(id, field, value) {
    setCategories(current => current.map(item => item._id === id ? { ...item, [field]: value } : item));
  }

  return <div className="dashboard-page">
    <div className="dashboard-page-heading"><div><span className="eyebrow">PLATFORM ADMINISTRATION</span><h1>Manage the platform.</h1><p>Manage account roles and the technology topics used across articles and recommendations.</p></div><span className="page-count"><Users size={15} /> {users.length} accounts</span></div>
    {error && <div className="error" role="alert">{error}</div>}
    {message && <div className="success" role="status">{message}</div>}

    <section className="dashboard-panel admin-users-panel">
      <div className="panel-heading"><div><h2><Users size={18} /> User accounts</h2><p>Assign reader, author, or administrator access. Your own administrator role cannot be removed here.</p></div></div>
      {loading && <div className="dashboard-loading">Loading platform accounts...</div>}
      {!loading && <div className="table-scroll"><table className="management-table">
        <thead><tr><th>Account</th><th>Joined</th><th>Role</th><th>Actions</th></tr></thead>
        <tbody>{users.map(item => {
          const isCurrentUser = String(item._id) === currentUserId;
          const role = item.role === "CONTRIBUTOR" ? "AUTHOR" : item.role;
          return <tr key={item._id}>
            <td><div className="admin-user-cell"><span className="mini-avatar">{String(item.name || "U").slice(0, 1).toUpperCase()}</span><span><strong>{item.name}</strong><small>{item.email}</small></span></div></td>
            <td>{item.createdAt ? new Date(item.createdAt).toLocaleDateString() : "—"}</td>
            <td><select value={role} disabled={isCurrentUser || busy === item._id} onChange={event => updateRole(item, event.target.value)} aria-label={`Role for ${item.name}`}>{roles.map(value => <option value={value} key={value}>{value}</option>)}</select></td>
            <td>{isCurrentUser ? <span className="admin-self-label">You</span> : <button type="button" className="icon-button danger-icon" disabled={busy === item._id} aria-label={`Delete ${item.name}`} title="Delete account" onClick={() => deleteUser(item)}><Trash2 size={16} /></button>}</td>
          </tr>;
        })}</tbody>
      </table></div>}
    </section>

    <section className="dashboard-panel">
      <div className="panel-heading"><div><h2>Technology categories</h2><p>Category renames update article and interest references. Categories with articles cannot be deleted.</p></div></div>
      <form className="admin-category-create" onSubmit={addCategory}>
        <label>Category name<input value={newCategory.name} maxLength="60" required onChange={event => setNewCategory(current => ({ ...current, name: event.target.value }))} placeholder="e.g. Data Engineering" /></label>
        <label>Description<input value={newCategory.description} maxLength="240" onChange={event => setNewCategory(current => ({ ...current, description: event.target.value }))} placeholder="Optional description" /></label>
        <button className="btn primary" type="submit" disabled={busy === "new-category"}>{busy === "new-category" ? "Adding..." : <><Plus size={16} /> Add category</>}</button>
      </form>
      <div className="admin-category-list">{categories.map(category => <div className="admin-category-row" key={category._id}>
        <label>Category<input value={category.name} maxLength="60" onChange={event => updateCategoryField(category._id, "name", event.target.value)} /></label>
        <label>Description<input value={category.description || ""} maxLength="240" onChange={event => updateCategoryField(category._id, "description", event.target.value)} /></label>
        <span className="admin-category-slug">{category.slug}</span>
        <button type="button" className="btn light small" disabled={busy === category._id} onClick={() => updateCategory(category)}>{busy === category._id ? "Saving..." : <><Save size={14} /> Save</>}</button>
        <button type="button" className="icon-button danger-icon" disabled={busy === category._id} aria-label={`Delete ${category.name}`} title="Delete category" onClick={() => deleteCategory(category)}><Trash2 size={15} /></button>
      </div>)}</div>
    </section>
  </div>;
}
