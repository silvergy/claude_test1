import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  },
);

export default api;

// Auth
export const auth = {
  login: (data: { username: string; password: string }) => api.post('/auth/login', data),
  register: (data: { username: string; password: string; realName: string; phone?: string; email?: string }) =>
    api.post('/auth/register', data),
  profile: () => api.get('/auth/profile'),
};

// Users
export const users = {
  list: () => api.get('/users'),
  create: (data: any) => api.post('/users', data),
  update: (id: number, data: any) => api.put(`/users/${id}`, data),
  delete: (id: number) => api.delete(`/users/${id}`),
};

// Certificate Types
export const certTypes = {
  list: () => api.get('/certificate-types'),
  get: (id: number) => api.get(`/certificate-types/${id}`),
  create: (data: any) => api.post('/certificate-types', data),
  update: (id: number, data: any) => api.put(`/certificate-types/${id}`, data),
  delete: (id: number) => api.delete(`/certificate-types/${id}`),
};

// Applications
export const applications = {
  list: (params?: any) => api.get('/applications', { params }),
  get: (id: number) => api.get(`/applications/${id}`),
  create: (data: any) => api.post('/applications', data),
  update: (id: number, data: any) => api.put(`/applications/${id}`, data),
  delete: (id: number) => api.delete(`/applications/${id}`),
  submit: (id: number) => api.post(`/applications/${id}/submit`),
};

// Reviews
export const reviews = {
  pending: () => api.get('/reviews/pending'),
  list: () => api.get('/reviews'),
  submit: (data: { applicationId: number; action: string; comment?: string }) => api.post('/reviews', data),
};

// Certificates
export const certificates = {
  list: (params?: any) => api.get('/certificates', { params }),
  get: (id: number) => api.get(`/certificates/${id}`),
  issue: (applicationId: number) => api.post('/certificates/issue', { applicationId }),
  revoke: (id: number, reason?: string) => api.post(`/certificates/${id}/revoke`, { reason }),
};

// Notifications
export const notifications = {
  list: () => api.get('/notifications'),
  unreadCount: () => api.get('/notifications/unread-count'),
  markRead: (id: number) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/read-all'),
};

// Dashboard
export const dashboard = {
  stats: () => api.get('/dashboard/stats'),
};
