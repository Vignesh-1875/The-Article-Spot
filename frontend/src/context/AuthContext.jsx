import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { authApi } from "../api";

const AuthContext = createContext(null);

function normalizeLoginResponse(data) {
  const token = data.token || data.accessToken || data.jwt;
  const raw = data.user || data.data?.user || data;
  const rawRole = String(raw.role || "").toUpperCase();
  return {
    token,
    user: {
      ...raw,
      id: raw._id || raw.id,
      name: raw.name || raw.fullName || "User",
      email: raw.email || "",
      role: rawRole === "CONTRIBUTOR" ? "AUTHOR" : rawRole
    }
  };
}

function getStoredUser() {
  try {
    const user = JSON.parse(localStorage.getItem("kb_user") || "null");
    if (user?.role === "CONTRIBUTOR") return { ...user, role: "AUTHOR" };
    return user;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("kb_token"));
  const [user, setUser] = useState(getStoredUser);

  async function login(credentials) {
    const response = await authApi.login(credentials);
    const result = normalizeLoginResponse(response.data);
    if (!result.token) throw new Error("No JWT token found in login response. Check your backend response.");
    if (!["ADMIN", "AUTHOR", "READER"].includes(result.user.role)) throw new Error("Login response must include role ADMIN, AUTHOR or READER.");
    localStorage.setItem("kb_token", result.token);
    localStorage.setItem("kb_user", JSON.stringify(result.user));
    setToken(result.token);
    setUser(result.user);
    return result.user;
  }
  async function register(details) { return authApi.register(details); }
  const updateUser = useCallback((updatedUser) => {
    const normalized = {
      ...updatedUser,
      id: updatedUser.id || updatedUser._id,
      role: updatedUser.role === "CONTRIBUTOR" ? "AUTHOR" : updatedUser.role
    };
    localStorage.setItem("kb_user", JSON.stringify(normalized));
    setUser(normalized);
  }, []);
  const logout = useCallback(() => {
    localStorage.removeItem("kb_token");
    localStorage.removeItem("kb_user");
    setToken(null); setUser(null);
  }, []);
  const value = useMemo(() => ({ token, user, login, register, updateUser, logout }), [token, user, updateUser, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() { return useContext(AuthContext); }
