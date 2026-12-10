import api from './api';

export const organizerService = {
  uploadBanner: async (file) => {
    const formData = new FormData();
    formData.append('banner', file);
    const { data } = await api.post('/organizer/events/upload-banner', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
  getMyEvents: async (status = 'ALL') => {
    const { data } = await api.get('/organizer/events', {
      params: status !== 'ALL' ? { status } : {},
    });
    return data;
  },
  getMyEventById: async (id) => {
    const { data } = await api.get(`/organizer/events/${id}`);
    return data;
  },
  createEvent: async (payload) => {
    const { data } = await api.post('/organizer/events', payload);
    return data;
  },
  updateEvent: async (id, payload) => {
    const { data } = await api.put(`/organizer/events/${id}`, payload);
    return data;
  },
  submitEvent: async (id) => {
    const { data } = await api.patch(`/organizer/events/${id}/submit`);
    return data;
  },
  deleteEvent: async (id) => {
    const { data } = await api.delete(`/organizer/events/${id}`);
    return data;
  },
};
