import api from './api';

export const adminService = {
  getAllEvents: async (params = {}) => {
    const { data } = await api.get('/admin/events', { params });
    return data;
  },
  approveEvent: async (id, isFeatured) => {
    const { data } = await api.patch(`/admin/events/${id}/approve`, { isFeatured });
    return data;
  },
  rejectEvent: async (id, reason) => {
    const { data } = await api.patch(`/admin/events/${id}/reject`, { reason });
    return data;
  },
  toggleFeatureEvent: async (id) => {
    const { data } = await api.patch(`/admin/events/${id}/feature`);
    return data;
  },
  getUsers: async (params = {}) => {
    const { data } = await api.get('/admin/users', { params });
    return data;
  },
  toggleUserStatus: async (id) => {
    const { data } = await api.patch(`/admin/users/${id}/toggle-status`);
    return data;
  },
  getCategories: async () => {
    const { data } = await api.get('/admin/categories');
    return data;
  },
  createCategory: async (payload) => {
    const { data } = await api.post('/admin/categories', payload);
    return data;
  },
  updateCategory: async (id, payload) => {
    const { data } = await api.put(`/admin/categories/${id}`, payload);
    return data;
  },
};
