import api from './api';

export const eventService = {
  getPublicStats: async () => {
    const { data } = await api.get('/events/stats');
    return data;
  },
  getEvents: async (params = {}) => {
    const { data } = await api.get('/events', { params });
    return data;
  },
  getEventById: async (id) => {
    const { data } = await api.get(`/events/${id}`);
    return data;
  },
  getCategories: async () => {
    const { data } = await api.get('/categories');
    return data;
  },
};
