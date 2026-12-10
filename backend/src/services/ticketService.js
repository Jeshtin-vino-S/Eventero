const crypto = require('crypto');
const QRCode = require('qrcode');
const Ticket = require('../models/Ticket');
const Seat = require('../models/Seat');

/**
 * Generate unique QR-backed Ticket documents for a confirmed Booking.
 * Creates one individual ticket per seat (for RESERVED_SEATING) or per quantity (for GENERAL_ADMISSION).
 */
const generateTicketsForBooking = async (booking, session = null) => {
  const existing = await Ticket.find({ booking: booking._id });
  if (existing.length > 0) return existing;

  const docsToCreate = [];

  if (booking.seats && booking.seats.length > 0) {
    const seats = await Seat.find({ _id: { $in: booking.seats } }).session(session);
    for (const seat of seats) {
      const ticketCode = `TCK-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      const qrToken = crypto.randomBytes(24).toString('hex');
      const qrPayload = JSON.stringify({ ticketCode, qrToken });
      const qrDataUrl = await QRCode.toDataURL(qrPayload, {
        width: 300,
        margin: 2,
        color: { dark: '#0D1226', light: '#FFFFFF' },
      });

      docsToCreate.push({
        ticketCode,
        qrToken,
        qrDataUrl,
        booking: booking._id,
        event: booking.event,
        user: booking.user,
        ticketType: seat.ticketType,
        tierName: seat.tierName,
        seatLabel: seat.label,
        status: 'VALID',
      });
    }
  } else {
    for (const item of booking.items) {
      for (let i = 0; i < item.quantity; i++) {
        const ticketCode = `TCK-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
        const qrToken = crypto.randomBytes(24).toString('hex');
        const qrPayload = JSON.stringify({ ticketCode, qrToken });
        const qrDataUrl = await QRCode.toDataURL(qrPayload, {
          width: 300,
          margin: 2,
          color: { dark: '#0D1226', light: '#FFFFFF' },
        });

        docsToCreate.push({
          ticketCode,
          qrToken,
          qrDataUrl,
          booking: booking._id,
          event: booking.event,
          user: booking.user,
          ticketType: item.ticketType,
          tierName: item.name,
          seatLabel: '',
          status: 'VALID',
        });
      }
    }
  }

  if (docsToCreate.length === 0) return [];
  const created = await Ticket.insertMany(docsToCreate, session ? { session } : {});
  return created;
};

module.exports = { generateTicketsForBooking };
