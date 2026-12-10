import api from './api';

export const dashboardService = {
  getUserDashboard: async () => {
    const { data } = await api.get('/dashboard/user');
    return data;
  },
  getOrganizerDashboard: async () => {
    const { data } = await api.get('/dashboard/organizer');
    return data;
  },
  getAdminDashboard: async () => {
    const { data } = await api.get('/dashboard/admin');
    return data;
  },
};
