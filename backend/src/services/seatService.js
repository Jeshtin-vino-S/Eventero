const Seat = require('../models/Seat');
const TicketType = require('../models/TicketType');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');

const ROW_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const SEATS_PER_ROW = 10;

/**
 * Generate interactive seat map for a RESERVED_SEATING event if seats don't exist yet.
 * Caps visual seat map to a clean grid matching the event's TicketType quantities (up to 120 seats per tier for fast UI rendering).
 */
const ensureSeatsForEvent = async (event) => {
  if (event.seatingType !== 'RESERVED_SEATING') return [];

  const existingCount = await Seat.countDocuments({ event: event._id });
  if (existingCount > 0) {
    return Seat.find({ event: event._id }).sort({ row: 1, number: 1 });
  }

  const ticketTypes = await TicketType.find({ event: event._id }).sort({ price: -1 });
  if (ticketTypes.length === 0) return [];

  const seatsToCreate = [];
  let rowIndex = 0;

  for (const tt of ticketTypes) {
    const targetSeats = Math.min(tt.totalQuantity, 40);
    let createdForTier = 0;

    while (createdForTier < targetSeats && rowIndex < ROW_LETTERS.length) {
      const rowLetter = ROW_LETTERS[rowIndex];
      for (let num = 1; num <= SEATS_PER_ROW && createdForTier < targetSeats; num++) {
        seatsToCreate.push({
          event: event._id,
          ticketType: tt._id,
          tierName: tt.name,
          row: rowLetter,
          number: num,
          label: `${rowLetter}${num}`,
          price: tt.price,
          status: 'AVAILABLE',
        });
        createdForTier += 1;
      }
      rowIndex += 1;
    }
  }

  if (seatsToCreate.length > 0) {
    await Seat.insertMany(seatsToCreate);
  }

  return Seat.find({ event: event._id }).sort({ row: 1, number: 1 });
};

/**
 * Release expired PENDING bookings and return their reserved seats & ticket inventory.
 */
const releaseExpiredReservations = async () => {
  const now = new Date();
  const expiredBookings = await Booking.find({
    status: 'PENDING',
    expiresAt: { $lte: now },
  });

  if (expiredBookings.length === 0) return 0;

  for (const booking of expiredBookings) {
    booking.status = 'EXPIRED';
    await booking.save();

    if (booking.seats && booking.seats.length > 0) {
      await Seat.updateMany(
        { _id: { $in: booking.seats }, booking: booking._id, status: 'RESERVED' },
        { $set: { status: 'AVAILABLE', reservedBy: null, reservedUntil: null, booking: null } }
      );
    }

    // Restore TicketType availableQuantity
    for (const item of booking.items) {
      await TicketType.findByIdAndUpdate(item.ticketType, {
        $inc: { availableQuantity: item.quantity },
      });
    }

    await Payment.updateMany(
      { booking: booking._id, status: 'CREATED' },
      { $set: { status: 'FAILED', failureReason: 'Reservation expired' } }
    );
  }

  return expiredBookings.length;
};

module.exports = {
  ensureSeatsForEvent,
  releaseExpiredReservations,
};
