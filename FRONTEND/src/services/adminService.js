import { api, API_BASE_URL, getStoredAdminToken } from './api';

export const adminService = {
  login: (username, password) => api.post('/auth/login', { username, password }),
  logout: () => api.post('/auth/logout', {}, { auth: true }),
  me: () => api.get('/auth/me', { auth: true }),

  getStats: () => api.get('/admin/stats', { auth: true }),

  listApplications: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        qs.set(k, String(v).trim());
      }
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return api.get(`/admin/applications${suffix}`, { auth: true });
  },
  getApplication: (applicationId) =>
    api.get(`/admin/applications/${encodeURIComponent(applicationId)}`, { auth: true }),
  updateStatus: (applicationId, payload) =>
    api.patch(`/admin/applications/${encodeURIComponent(applicationId)}/status`, payload, { auth: true }),
  addNote: (applicationId, note) =>
    api.post(`/admin/applications/${encodeURIComponent(applicationId)}/notes`, { note }, { auth: true }),
  assignReviewer: (applicationId, reviewerId) =>
    api.patch(`/admin/applications/${encodeURIComponent(applicationId)}/reviewer`, { reviewerId }, { auth: true }),
  assignEvaluator: (applicationId, evaluatorName) =>
    api.patch(`/admin/applications/${encodeURIComponent(applicationId)}/reviewer`, { evaluatorName }, { auth: true }),
  updateOnboarding: (applicationId, payload) =>
    api.patch(`/admin/applications/${encodeURIComponent(applicationId)}/onboarding`, payload, { auth: true }),

  async downloadCsv(params = {}) {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') qs.set(k, String(v).trim());
    });
    const token = getStoredAdminToken();
    const res = await fetch(
      `${API_BASE_URL}/admin/applications/export${qs.toString() ? `?${qs.toString()}` : ''}`,
      {
        credentials: 'include',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }
    );
    if (!res.ok) throw new Error('Failed to export applications CSV.');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pixelit-applications-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },

  listInterviews: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v) qs.set(k, v);
    });
    return api.get(`/admin/interviews${qs.toString() ? `?${qs.toString()}` : ''}`, { auth: true });
  },
  scheduleInterview: (payload) => api.post('/admin/interviews', payload, { auth: true }),
  rescheduleInterview: (id, payload) =>
    api.patch(`/admin/interviews/${id}/reschedule`, payload, { auth: true }),
  cancelInterview: (id, payload) =>
    api.patch(`/admin/interviews/${id}/cancel`, payload, { auth: true }),
  saveInterviewFeedback: (id, payload) =>
    api.patch(`/admin/interviews/${id}/feedback`, payload, { auth: true }),

  getConfig: () => api.get('/admin/config', { auth: true }),
  updateConfig: (payload) => api.patch('/admin/config', payload, { auth: true }),

  listDepartments: () => api.get('/admin/departments', { auth: true }),
  createDepartment: (payload) => api.post('/admin/departments', payload, { auth: true }),
  updateDepartment: (id, payload) => api.patch(`/admin/departments/${id}`, payload, { auth: true }),
  deleteDepartment: (id) => api.delete(`/admin/departments/${id}`, { auth: true }),

  createPosition: (payload) => api.post('/admin/positions', payload, { auth: true }),
  updatePosition: (id, payload) => api.patch(`/admin/positions/${id}`, payload, { auth: true }),
  deletePosition: (id) => api.delete(`/admin/positions/${id}`, { auth: true }),

  listFaqs: () => api.get('/admin/faqs', { auth: true }),
  createFaq: (payload) => api.post('/admin/faqs', payload, { auth: true }),
  updateFaq: (id, payload) => api.patch(`/admin/faqs/${id}`, payload, { auth: true }),
  deleteFaq: (id) => api.delete(`/admin/faqs/${id}`, { auth: true }),

  listNotifications: (status = '') =>
    api.get(`/admin/notifications${status ? `?status=${encodeURIComponent(status)}` : ''}`, { auth: true }),
  retryNotification: (id) => api.post(`/admin/notifications/${id}/retry`, {}, { auth: true }),

  listAdmins: () => api.get('/admin/users', { auth: true }),
  createAdmin: (payload) => api.post('/admin/users', payload, { auth: true }),
};
