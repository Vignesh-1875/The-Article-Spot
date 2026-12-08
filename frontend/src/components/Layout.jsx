import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  function signOut() { logout(); navigate("/login"); }
  return <div className="shell">
    <header className="topbar">
      <NavLink to="/" className="brand"><span className="mark">K</span> Knowledge Hub</NavLink>
      <nav><NavLink to="/articles">Published articles</NavLink>
        {user?.role === "CONTRIBUTOR" && <NavLink to="/contributor">My dashboard</NavLink>}
        {user?.role === "ADMIN" && <NavLink to="/admin">Admin dashboard</NavLink>}
      </nav>
      <div className="account">{user ? <><span>{user.name} · {user.role}</span><button className="btn light small" onClick={signOut}>Log out</button></> : <NavLink to="/login">Log in</NavLink>}</div>
    </header>
    <main><Outlet /></main>
    <footer>Knowledge Hub · Internal Knowledge Base</footer>
  </div>;
}
