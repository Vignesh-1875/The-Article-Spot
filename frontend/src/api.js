import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000",
  headers: { "Content-Type": "application/json" }
});

// Add the saved JWT to requests that need authentication.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("kb_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const authApi = {
  register: (data) => api.post("/api/auth/register", data),
  login: (data) => api.post("/api/auth/login", data)
};
export const articleApi = {
  create: (data) => api.post("/api/articles", data),
  mine: () => api.get("/api/articles/my"),
  pending: () => api.get("/api/articles/pending"),
  published: () => api.get("/api/published"),
  approve: (id) => api.patch(`/api/articles/${id}/approve`),
  reject: (id) => api.patch(`/api/articles/${id}/reject`)
};
export function getErrorMessage(error) {
  return error.response?.data?.message || error.response?.data?.error || error.message || "Something went wrong.";
}
