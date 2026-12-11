import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Layout from "./components/Layout";
import DashboardLayout from "./components/DashboardLayout";
import Login from "./pages/Login";
import Register from "./pages/Register";
import AdminDashboard from "./pages/AdminDashboard";
import PublishedArticles from "./pages/PublishedArticles";
import DashboardOverview from "./pages/DashboardOverview";
import MyArticlesPage from "./pages/MyArticlesPage";
import ArticleManagementPage from "./pages/ArticleManagementPage";
import ArticleEditorPage from "./pages/ArticleEditorPage";
import ProfilePage from "./pages/ProfilePage";
import SavedArticlesPage from "./pages/SavedArticlesPage";
import RecommendationsPage from "./pages/RecommendationsPage";
import ReadingHistoryPage from "./pages/ReadingHistoryPage";
import NotificationsPage from "./pages/NotificationsPage";
import SettingsPage from "./pages/SettingsPage";
import ArticleDetailPage from "./pages/ArticleDetailPage";
import AdminManagementPage from "./pages/AdminManagementPage";

function Home() {
  return <Navigate to="/articles" replace />;
}
function Protected({ roles, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

function getInitialTheme() {
  try {
    const savedTheme = localStorage.getItem("article-spot:theme");
    if (savedTheme === "light" || savedTheme === "dark") return savedTheme;
  } catch (error) {
    console.error("Unable to read the saved color theme.", error);
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export default function App() {
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.setAttribute("content", theme === "dark" ? "#101827" : "#f8fafc");
  }, [theme]);

  function toggleTheme() {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    try {
      localStorage.setItem("article-spot:theme", nextTheme);
    } catch (error) {
      console.error("Unable to save the color theme preference.", error);
    }
  }

  return <Routes>
    <Route path="/login" element={<Login theme={theme} onToggleTheme={toggleTheme} />} />
    <Route path="/register" element={<Register theme={theme} onToggleTheme={toggleTheme} />} />
    <Route element={<Layout theme={theme} onToggleTheme={toggleTheme} />}>
      <Route path="/" element={<Home />} />
      <Route path="/contributor" element={<Protected roles={["AUTHOR", "CONTRIBUTOR"]}><Navigate to="/dashboard/articles" replace /></Protected>} />
      <Route path="/admin" element={<Protected roles={["ADMIN"]}><AdminDashboard /></Protected>} />
      <Route path="/articles" element={<PublishedArticles />} />
      <Route path="/articles/:idOrSlug" element={<ArticleDetailPage />} />
    </Route>
    <Route path="/dashboard" element={<Protected><DashboardLayout theme={theme} onToggleTheme={toggleTheme} /></Protected>}>
      <Route index element={<DashboardOverview />} />
      <Route path="profile" element={<ProfilePage />} />
      <Route path="saved" element={<SavedArticlesPage />} />
      <Route path="recommendations" element={<RecommendationsPage />} />
      <Route path="history" element={<ReadingHistoryPage />} />
      <Route path="notifications" element={<NotificationsPage />} />
      <Route path="settings" element={<SettingsPage />} />
      <Route path="admin" element={<Protected roles={["ADMIN"]}><AdminManagementPage /></Protected>} />
      <Route path="my-articles" element={<Protected roles={["AUTHOR", "CONTRIBUTOR", "ADMIN"]}><MyArticlesPage /></Protected>} />
      <Route path="articles" element={<Protected roles={["AUTHOR", "CONTRIBUTOR", "ADMIN"]}><ArticleManagementPage /></Protected>} />
      <Route path="articles/new" element={<Protected roles={["AUTHOR", "CONTRIBUTOR", "ADMIN"]}><ArticleEditorPage /></Protected>} />
      <Route path="articles/:articleId/edit" element={<Protected roles={["AUTHOR", "CONTRIBUTOR", "ADMIN"]}><ArticleEditorPage /></Protected>} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>;
}
