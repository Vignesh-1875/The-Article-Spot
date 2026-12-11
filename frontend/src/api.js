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
  login: (data) => api.post("/api/auth/login", data),
  me: () => api.get("/api/auth/me"),
  updateProfile: (data) => api.patch("/api/auth/profile", data),
  preferences: (data) => api.patch("/api/auth/preferences", data),
  changePassword: (data) => api.post("/api/auth/change-password", data),
  deleteAccount: (data) => api.delete("/api/auth/account", { data })
};
export const userAdminApi = {
  list: () => api.get("/api/auth/users"),
  updateRole: (id, role) => api.patch(`/api/auth/users/${id}/role`, { role }),
  remove: (id) => api.delete(`/api/auth/users/${id}`)
};
export const articleApi = {
  create: (data) => api.post("/api/articles", data),
  mine: () => api.get("/api/articles/my"),
  manage: (params) => api.get("/api/articles/manage", { params }),
  edit: (id) => api.get(`/api/articles/${id}/edit`),
  update: (id, data) => api.put(`/api/articles/${id}`, data),
  updateStatus: (id, data) => api.patch(`/api/articles/${id}/status`, data),
  remove: (id) => api.delete(`/api/articles/${id}`),
  duplicate: (id) => api.post(`/api/articles/${id}/duplicate`),
  pending: () => api.get("/api/articles/pending"),
  published: (params) => api.get("/api/published", { params }),
  publishedById: (idOrSlug) => api.get(`/api/published/${idOrSlug}`),
  approve: (id) => api.patch(`/api/articles/${id}/approve`),
  reject: (id) => api.patch(`/api/articles/${id}/reject`)
};
export const categoryApi = {
  list: () => api.get("/api/categories"),
  create: (data) => api.post("/api/categories", data),
  update: (id, data) => api.patch(`/api/categories/${id}`, data),
  remove: (id) => api.delete(`/api/categories/${id}`)
};
export const bookmarkApi = {
  list: () => api.get("/api/bookmarks"),
  save: (articleId, collection) => api.post("/api/bookmarks", { articleId, collection }),
  update: (id, collection) => api.patch(`/api/bookmarks/${id}`, { collection }),
  remove: (id) => api.delete(`/api/bookmarks/${id}`)
};
export const historyApi = {
  list: () => api.get("/api/history"),
  track: (articleId, data = {}) => api.post("/api/history", { articleId, ...data }),
  remove: (id) => api.delete(`/api/history/${id}`),
  clear: () => api.delete("/api/history/clear")
};
export const dashboardApi = { overview: () => api.get("/api/dashboard") };
export const recommendationApi = { list: (params) => api.get("/api/recommendations", { params }) };
export const interestApi = {
  list: () => api.get("/api/interests"),
  update: (categories) => api.put("/api/interests", { categories })
};
export const notificationApi = {
  list: () => api.get("/api/notifications"),
  markRead: (id) => api.patch(`/api/notifications/${id}/read`),
  markAllRead: () => api.patch("/api/notifications/read-all"),
  remove: (id) => api.delete(`/api/notifications/${id}`)
};
export const commentApi = {
  list: (idOrSlug) => api.get(`/api/published/${idOrSlug}/comments`),
  create: (data) => api.post("/api/comments", data)
};
export function getErrorMessage(error) {
  return error.response?.data?.message || error.response?.data?.error || error.message || "Something went wrong.";
}
