import { useEffect, useState } from "react";
import { Bell, Check, CheckCheck, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { getErrorMessage, notificationApi } from "../api";

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    notificationApi.list()
      .then(response => {
        if (!active) return;
        setNotifications(response.data.notifications || []);
        setUnread(response.data.unread || 0);
      })
      .catch(requestError => { if (active) setError(getErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function markAllRead() {
    try {
      await notificationApi.markAllRead();
      const now = new Date().toISOString();
      setNotifications(current => current.map(item => ({ ...item, readAt: item.readAt || now })));
      setUnread(0);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  async function markRead(id) {
    try {
      await notificationApi.markRead(id);
      setNotifications(current => current.map(item => item._id === id ? { ...item, readAt: new Date().toISOString() } : item));
      setUnread(current => Math.max(0, current - 1));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  async function remove(id) {
    try {
      await notificationApi.remove(id);
      const notification = notifications.find(item => item._id === id);
      setNotifications(current => current.filter(item => item._id !== id));
      if (notification && !notification.readAt) setUnread(current => Math.max(0, current - 1));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  return <div className="dashboard-page">
    <div className="dashboard-page-heading"><div><span className="eyebrow">ACCOUNT UPDATES</span><h1>Notifications</h1><p>Important updates about your articles and reading activity.</p></div>{unread > 0 && <button className="btn light" type="button" onClick={markAllRead}><CheckCheck size={16} /> Mark all read</button>}</div>
    {error && <div className="error" role="alert">{error}</div>}
    <section className="dashboard-panel">
      <div className="panel-heading"><div><h2>Your notifications</h2><p>{unread ? `${unread} unread` : "You’re all caught up"}</p></div></div>
      {loading && <div className="dashboard-loading">Loading notifications...</div>}
      {!loading && notifications.length === 0 && <div className="dashboard-empty"><Bell size={24} /><strong>No notifications yet</strong><span>Publication updates and account activity will show up here.</span></div>}
      {!loading && <div className="notification-list">{notifications.map(item => <article className={`notification-row ${item.readAt ? "" : "unread"}`} key={item._id}>
        <span className={`notification-type-icon ${item.type?.toLowerCase()}`}><Bell size={17} /></span>
        <div className="notification-copy"><strong>{item.title}</strong><p>{item.message}</p><small>{new Date(item.createdAt).toLocaleString()}</small></div>
        <div className="notification-actions">{!item.readAt && <button type="button" className="icon-button" title="Mark as read" aria-label="Mark as read" onClick={() => markRead(item._id)}><Check size={17} /></button>}{item.link && <Link to={item.link} onClick={() => { if (!item.readAt) markRead(item._id); }} className="icon-button" aria-label="Open notification" title="Open notification">→</Link>}<button type="button" className="icon-button" title="Delete notification" aria-label="Delete notification" onClick={() => remove(item._id)}><Trash2 size={16} /></button></div>
      </article>)}</div>}
    </section>
  </div>;
}
