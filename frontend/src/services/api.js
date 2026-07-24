import axios from 'axios';

const BASE_URL = 'http://localhost:8081/api';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
});

// ---- token storage helpers ----
export const tokenStore = {
  getAccessToken: () => localStorage.getItem('accessToken'),
  getRefreshToken: () => localStorage.getItem('refreshToken'),
  setTokens: (accessToken, refreshToken) => {
    localStorage.setItem('accessToken', accessToken);
    if (refreshToken) localStorage.setItem('refreshToken', refreshToken);
  },
  clear: () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
  },
};

api.interceptors.request.use(
  (config) => {
    const token = tokenStore.getAccessToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// Silent refresh: on a 401 (expired access token), try once to refresh and
// replay the original request before giving up and sending the user to /login.
let refreshInFlight = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const { config, response } = error;
    const isAuthRoute = config?.url?.includes('/auth/');

    if (response?.status === 401 && !config._retried && !isAuthRoute) {
      config._retried = true;
      const refreshToken = tokenStore.getRefreshToken();

      if (!refreshToken) {
        tokenStore.clear();
        window.location.href = '/login';
        return Promise.reject(error);
      }

      try {
        if (!refreshInFlight) {
          refreshInFlight = axios
            .post(`${BASE_URL}/auth/refresh`, { refreshToken })
            .finally(() => { refreshInFlight = null; });
        }
        const { data } = await refreshInFlight;
        const { token, refreshToken: newRefreshToken } = data.data;
        tokenStore.setTokens(token, newRefreshToken);
        config.headers.Authorization = `Bearer ${token}`;
        return api(config);
      } catch (refreshError) {
        tokenStore.clear();
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// ===================== AUTH =====================
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  refresh: (refreshToken) => api.post('/auth/refresh', { refreshToken }),
  logout: (refreshToken) => api.post('/auth/logout', { refreshToken }),
};

// ===================== DOCUMENTS =====================
export const documentAPI = {
  upload: (file, folderId) => {
    const formData = new FormData();
    formData.append('file', file);
    const params = folderId ? { folderId } : {};
    return api.post('/documents/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      params,
    });
  },
  getMyDocuments: ({ folderId, search, page = 0, size = 12 } = {}) =>
    api.get('/documents/my', { params: { folderId, search, page, size } }),
  moveToTrash: (id) => api.delete(`/documents/${id}`),
  getTrash: ({ page = 0, size = 12 } = {}) => api.get('/documents/trash', { params: { page, size } }),
  restore: (id) => api.post(`/documents/${id}/restore`),
  permanentDelete: (id) => api.delete(`/documents/${id}/permanent`),
  moveToFolder: (id, folderId) => api.patch(`/documents/${id}/folder`, { folderId }),
  uploadNewVersion: (id, file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post(`/documents/${id}/versions`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  getVersionHistory: (id) => api.get(`/documents/${id}/versions`),
  downloadVersionUrl: (id, versionNumber) => `${BASE_URL}/documents/${id}/versions/${versionNumber}/download`,
};

// ===================== FOLDERS =====================
export const folderAPI = {
  create: (name) => api.post('/folders', { name }),
  getMine: () => api.get('/folders'),
  rename: (id, name) => api.put(`/folders/${id}`, { name }),
  delete: (id) => api.delete(`/folders/${id}`),
};

// ===================== SHARE LINKS =====================
export const shareAPI = {
  generateLink: (documentId, options) => api.post(`/share/${documentId}`, options),
  getDocumentLinks: (documentId) => api.get(`/share/document/${documentId}`),
  getMyLinks: () => api.get('/share/my-links'),
  deactivateLink: (linkId) => api.delete(`/share/${linkId}/deactivate`),
  getAccessLogs: (linkId) => api.get(`/share/${linkId}/logs`),
  getLinkInfo: (token) => axios.get(`${BASE_URL}/share/${token}/info`),
  downloadUrl: (token, password) =>
    `${BASE_URL}/download/${token}${password ? `?password=${encodeURIComponent(password)}` : ''}`,
};

// ===================== DASHBOARD =====================
export const dashboardAPI = {
  getStats: () => api.get('/dashboard/stats'),
};

// ===================== ADMIN =====================
export const adminAPI = {
  getUsers: () => api.get('/admin/users'),
  getDocuments: ({ page = 0, size = 20 } = {}) => api.get('/admin/documents', { params: { page, size } }),
  setUserEnabled: (userId, enabled) => api.patch(`/admin/users/${userId}/status`, { enabled }),
};

export default api;
