import { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Bell, BookOpen, Bookmark, ChevronLeft, FileText, History, Home,
  LogOut, Menu, PenSquare, Search, Settings, ShieldCheck, Sparkles,
  UserRound, X
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import ThemeToggle from "./ThemeToggle";

const readerLinks = [
  { to: "/dashboard", label: "Overview", icon: Home, end: true },
  { to: "/dashboard/profile", label: "My Profile", icon: UserRound },
  { to: "/dashboard/saved", label: "Saved Articles", icon: Bookmark },
  { to: "/dashboard/recommendations", label: "For You", icon: Sparkles },
  { to: "/dashboard/history", label: "Reading History", icon: History },
  { to: "/dashboard/notifications", label: "Notifications", icon: Bell },
  { to: "/dashboard/settings", label: "Settings", icon: Settings }
];

const authorLinks = [
  { to: "/dashboard/my-articles", label: "My Articles", icon: BookOpen },
  { to: "/dashboard/articles", label: "Edit Articles", icon: FileText },
  { to: "/dashboard/articles/new", label: "Create Article", icon: PenSquare }
];

export default function DashboardLayout({ theme, onToggleTheme }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const canWrite = ["AUTHOR", "CONTRIBUTOR", "ADMIN"].includes(user?.role);
  const currentLabel = [...readerLinks, ...authorLinks].find(item => item.to === location.pathname)?.label
    || (location.pathname.includes("/articles/") ? "Article editor" : "Dashboard");

  function signOut() {
    logout();
    navigate("/login");
  }

  function closeMobileNav() {
    setMobileOpen(false);
  }

  const sidebar = <aside className={`dashboard-sidebar ${collapsed ? "is-collapsed" : ""} ${mobileOpen ? "is-open" : ""}`}>
    <div className="sidebar-brand">
      <span className="dashboard-brand-mark">T</span>
      {!collapsed && <span>The Article Spot <small>YOUR WORKSPACE</small></span>}
    </div>
    <nav className="dashboard-nav" aria-label="Dashboard navigation">
      <span className="sidebar-section-label">WORKSPACE</span>
      {readerLinks.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} title={collapsed ? label : undefined} onClick={closeMobileNav}>
        <Icon size={18} /><span>{label}</span>
      </NavLink>)}
      {canWrite && <>
        <span className="sidebar-section-label">AUTHOR STUDIO</span>
        {authorLinks.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} title={collapsed ? label : undefined} onClick={closeMobileNav}>
          <Icon size={18} /><span>{label}</span>
        </NavLink>)}
      </>}
      {user?.role === "ADMIN" && <><span className="sidebar-section-label">PLATFORM</span><NavLink to="/admin" title={collapsed ? "Review desk" : undefined} onClick={closeMobileNav}><ShieldCheck size={18} /><span>Review desk</span></NavLink><NavLink to="/dashboard/admin" title={collapsed ? "Manage platform" : undefined} onClick={closeMobileNav}><Settings size={18} /><span>Manage platform</span></NavLink></>}
    </nav>
    <div className="sidebar-bottom">
      <div className="sidebar-user">
        <span className="profile-avatar sidebar-avatar">{user?.avatar ? <img src={user.avatar} alt="" /> : String(user?.name || "U").slice(0, 1).toUpperCase()}</span>
        {!collapsed && <span className="sidebar-user-info"><strong>{user?.name}</strong><small>{user?.role === "ADMIN" ? "Administrator" : user?.role === "AUTHOR" || user?.role === "CONTRIBUTOR" ? "Author account" : "Reader account"}</small></span>}
      </div>
      <button className="sidebar-logout" type="button" onClick={signOut}><LogOut size={17} /><span>{collapsed ? "" : "Log out"}</span></button>
    </div>
  </aside>;

  return <div className={`dashboard-layout ${collapsed ? "sidebar-collapsed" : ""} min-h-screen`}>
    {mobileOpen && <button className="dashboard-backdrop" type="button" aria-label="Close navigation" onClick={closeMobileNav} />}
    {sidebar}
    <section className="dashboard-main">
      <header className="dashboard-topbar">
        <div className="dashboard-topbar-left">
          <button className="icon-button mobile-menu-button" type="button" aria-label={mobileOpen ? "Close menu" : "Open menu"} onClick={() => setMobileOpen(!mobileOpen)}>{mobileOpen ? <X size={20} /> : <Menu size={20} />}</button>
          <button className="icon-button collapse-button" type="button" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={() => setCollapsed(!collapsed)}><ChevronLeft size={18} /></button>
          <div><span className="breadcrumb-label">DASHBOARD</span><strong>{currentLabel}</strong></div>
        </div>
        <div className="dashboard-topbar-actions">
          <NavLink className="dashboard-search-link" to="/articles"><Search size={17} /><span>Explore articles</span></NavLink>
          <NavLink className="icon-button notification-shortcut" to="/dashboard/notifications" aria-label="Notifications"><Bell size={18} /></NavLink>
          <ThemeToggle theme={theme} onToggle={onToggleTheme} className="dashboard-theme-toggle" />
          <NavLink className="topbar-avatar" to="/dashboard/profile" aria-label="Open profile">{user?.avatar ? <img src={user.avatar} alt="" /> : String(user?.name || "U").slice(0, 1).toUpperCase()}</NavLink>
        </div>
      </header>
      <div className="dashboard-content"><Outlet context={{ theme, onToggleTheme }} /></div>
    </section>
  </div>;
}
