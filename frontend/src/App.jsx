import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ContributorDashboard from "./pages/ContributorDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import PublishedArticles from "./pages/PublishedArticles";

function Home() {
  const { user } = useAuth();
  return <Navigate to={!user ? "/login" : user.role === "ADMIN" ? "/admin" : "/contributor"} replace />;
}
function Protected({ roles, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}
export default function App() {
  return <Routes>
    <Route path="/login" element={<Login />} />
    <Route path="/register" element={<Register />} />
    <Route element={<Layout />}>
      <Route path="/" element={<Home />} />
      <Route path="/contributor" element={<Protected roles={["CONTRIBUTOR"]}><ContributorDashboard /></Protected>} />
      <Route path="/admin" element={<Protected roles={["ADMIN"]}><AdminDashboard /></Protected>} />
      <Route path="/articles" element={<PublishedArticles />} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>;
}
