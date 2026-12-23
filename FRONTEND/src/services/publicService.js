import { api } from './api';

export const publicService = {
  async getConfig() {
    const res = await api.get('/config');
    return res.data;
  },
  async getDepartments({ acceptingOnly = false } = {}) {
    const query = acceptingOnly ? '?accepting=true' : '';
    const res = await api.get(`/departments${query}`);
    return res.data || [];
  },
  async getFaqs() {
    const res = await api.get('/faqs');
    return res.data || [];
  },
  async getApplicantsStatus() {
    const res = await api.get('/applicants/status');
    return res.data || [];
  },
};
