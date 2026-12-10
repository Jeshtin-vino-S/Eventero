import api from './api';

export const bookingService = {
  getEventSeats: async (eventId) => {
    const { data } = await api.get(`/bookings/events/${eventId}/seats`);
    return data;
  },
  createOrder: async (payload) => {
    const { data } = await api.post('/bookings/create-order', payload);
    return data;
  },
  verifyPayment: async (payload) => {
    const { data } = await api.post('/bookings/verify-payment', payload);
    return data;
  },
  failPayment: async (bookingId, reason) => {
    const { data } = await api.post(`/bookings/${bookingId}/payment-failed`, { reason });
    return data;
  },
  getMyBookings: async () => {
    const { data } = await api.get('/bookings/my');
    return data;
  },
  getBookingById: async (id) => {
    const { data } = await api.get(`/bookings/${id}`);
    return data;
  },
  cancelBooking: async (id, reason) => {
    const { data } = await api.patch(`/bookings/${id}/cancel`, { reason });
    return data;
  },
};
