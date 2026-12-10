import api from './api';

export const ticketService = {
  getMyTickets: async (bookingId) => {
    const { data } = await api.get('/tickets/my', {
      params: bookingId ? { bookingId } : {},
    });
    return data;
  },
  getBookingTickets: async (bookingId) => {
    const { data } = await api.get(`/tickets/booking/${bookingId}`);
    return data;
  },
  verifyTicket: async (qrPayload) => {
    const { data } = await api.post('/tickets/verify', { qrPayload });
    return data;
  },
  getRecentCheckIns: async () => {
    const { data } = await api.get('/tickets/check-ins');
    return data;
  },
};
