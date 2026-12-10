import api from './api';

export const phase5Service = {
  // Notifications
  getNotifications: async () => {
    const { data } = await api.get('/notifications');
    return data;
  },
  markNotificationRead: async (id) => {
    const { data } = await api.patch(`/notifications/${id}/read`);
    return data;
  },
  markAllNotificationsRead: async () => {
    const { data } = await api.patch('/notifications/read-all');
    return data;
  },

  // Coupons
  validateCoupon: async (payload) => {
    const { data } = await api.post('/coupons/validate', payload);
    return data;
  },
  getCoupons: async () => {
    const { data } = await api.get('/coupons');
    return data;
  },
  createCoupon: async (payload) => {
    const { data } = await api.post('/coupons', payload);
    return data;
  },
  toggleCoupon: async (id) => {
    const { data } = await api.patch(`/coupons/${id}/toggle`);
    return data;
  },

  // Waitlist
  joinWaitlist: async (eventId) => {
    const { data } = await api.post(`/waitlist/${eventId}`);
    return data;
  },

  // Analytics & Reports
  getOrganizerAnalytics: async () => {
    const { data } = await api.get('/dashboard/organizer/analytics');
    return data;
  },
  getAdminAnalytics: async () => {
    const { data } = await api.get('/admin/analytics');
    return data;
  },
  downloadCsvReport: async (endpoint, filename) => {
    const response = await api.get(endpoint, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};
