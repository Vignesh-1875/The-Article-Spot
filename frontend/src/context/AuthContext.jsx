import { createContext, useContext, useMemo, useState } from "react";
import { authApi } from "../api";

const AuthContext = createContext(null);

function normalizeLoginResponse(data) {
  const token = data.token || data.accessToken || data.jwt;
  const raw = data.user || data.data?.user || data;
  return {
    token,
    user: {
      id: raw._id || raw.id,
      name: raw.name || raw.fullName || "User",
      email: raw.email || "",
      role: String(raw.role || "").toUpperCase()
    }
  };
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("kb_token"));
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("kb_user") || "null"); }
    catch { return null; }
  });

  async function login(credentials) {
    const response = await authApi.login(credentials);
    const result = normalizeLoginResponse(response.data);
    if (!result.token) throw new Error("No JWT token found in login response. Check your backend response.");
    if (!["ADMIN", "CONTRIBUTOR"].includes(result.user.role)) throw new Error("Login response must include role ADMIN or CONTRIBUTOR.");
    localStorage.setItem("kb_token", result.token);
    localStorage.setItem("kb_user", JSON.stringify(result.user));
    setToken(result.token);
    setUser(result.user);
    return result.user;
  }
  async function register(details) { return authApi.register(details); }
  function logout() {
    localStorage.removeItem("kb_token");
    localStorage.removeItem("kb_user");
    setToken(null); setUser(null);
  }
  const value = useMemo(() => ({ token, user, login, register, logout }), [token, user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() { return useContext(AuthContext); }
