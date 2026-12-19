const Event = require('../models/Event');
const TicketType = require('../models/TicketType');
const Seat = require('../models/Seat');
const Waitlist = require('../models/Waitlist');
const { logActivity } = require('./notificationService');

/**
 * Automatically delete events whose endDate has passed,
 * along with their TicketType, Seat, and Waitlist documents.
 */
const deleteExpiredEvents = async () => {
  const now = new Date();
  const expiredEvents = await Event.find({ endDate: { $lt: now } }).select('_id title endDate');

  if (expiredEvents.length === 0) return 0;

  const expiredIds = expiredEvents.map((e) => e._id);
  const titles = expiredEvents.map((e) => e.title).join(', ');

  await Promise.all([
    TicketType.deleteMany({ event: { $in: expiredIds } }),
    Seat.deleteMany({ event: { $in: expiredIds } }),
    Waitlist.deleteMany({ event: { $in: expiredIds } }),
  ]);

  const result = await Event.deleteMany({ _id: { $in: expiredIds } });

  await logActivity({
    action: 'EXPIRED_EVENTS_DELETED',
    targetType: 'Event',
    details: `Auto-deleted ${result.deletedCount} expired event(s): ${titles}`,
  });

  console.log(`Auto-deleted ${result.deletedCount} expired event(s): ${titles}`);
  return result.deletedCount;
};

module.exports = { deleteExpiredEvents };
