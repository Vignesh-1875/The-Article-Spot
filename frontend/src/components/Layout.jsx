import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ThemeToggle from "./ThemeToggle";

export default function Layout({ theme, onToggleTheme }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function signOut() { logout(); navigate("/login"); }

  return <div className="shell">
    <header className="topbar">
      <NavLink to="/" className="brand"><span className="mark">A</span> The Article Spot</NavLink>
      <nav><NavLink to="/articles">Explore articles</NavLink>
        {user && <NavLink to="/dashboard">Dashboard</NavLink>}
        {(user?.role === "CONTRIBUTOR" || user?.role === "AUTHOR") && <NavLink to="/dashboard/articles/new">Write an article</NavLink>}
        {user?.role === "ADMIN" && <NavLink to="/admin">Review desk</NavLink>}
      </nav>
      <div className="account">{user ? <><span className="account-name">{user.name}</span><button className="btn light small" onClick={signOut}>Log out</button></> : <><NavLink to="/login">Log in</NavLink><NavLink className="btn primary small" to="/register">Join us</NavLink></>}</div>
      <ThemeToggle theme={theme} onToggle={onToggleTheme} />
    </header>
    <main><Outlet /></main>
    <footer>The Article Spot · A place for ideas worth sharing.</footer>
  </div>;
}
