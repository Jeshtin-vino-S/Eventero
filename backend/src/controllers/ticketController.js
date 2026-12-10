const Ticket = require('../models/Ticket');
const Booking = require('../models/Booking');
const Event = require('../models/Event');

// @desc    Get all QR tickets for logged-in user
// @route   GET /api/tickets/my
// @access  Private
const getMyTickets = async (req, res, next) => {
  try {
    const filter = { user: req.user._id };
    if (req.query.bookingId) {
      filter.booking = req.query.bookingId;
    }

    const tickets = await Ticket.find(filter)
      .populate('event', 'title slug bannerUrl startDate endDate venue')
      .populate('booking', 'bookingRef totalAmount status')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: { tickets } });
  } catch (error) {
    next(error);
  }
};

// @desc    Get QR tickets for a specific booking
// @route   GET /api/tickets/booking/:bookingId
// @access  Private
const getBookingTickets = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.bookingId)
      .populate('event', 'title slug bannerUrl startDate endDate venue');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (req.user.role !== 'ADMIN' && booking.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const tickets = await Ticket.find({ booking: booking._id })
      .populate('event', 'title slug bannerUrl startDate endDate venue')
      .populate('booking', 'bookingRef');

    res.json({ success: true, data: { booking, tickets } });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify QR ticket & check in attendee (Organizer / Admin)
// @route   POST /api/tickets/verify
// @access  Private (ORGANIZER, ADMIN)
const verifyAndCheckInTicket = async (req, res, next) => {
  try {
    const rawInput = (req.body?.qrPayload || req.body?.ticketCode || '').trim();
    if (!rawInput) {
      return res.status(400).json({ success: false, message: 'QR payload or ticket code is required' });
    }

    let query = {};
    try {
      const parsed = JSON.parse(rawInput);
      if (parsed.qrToken) {
        query = { qrToken: parsed.qrToken };
      } else if (parsed.ticketCode) {
        query = { ticketCode: parsed.ticketCode.toUpperCase() };
      }
    } catch {
      if (rawInput.toUpperCase().startsWith('TCK-')) {
        query = { ticketCode: rawInput.toUpperCase() };
      } else {
        query = { qrToken: rawInput };
      }
    }

    const ticket = await Ticket.findOne(query)
      .populate('event', 'title startDate venue organizer')
      .populate('user', 'name email phone')
      .populate('booking', 'bookingRef')
      .populate('checkedInBy', 'name');

    if (!ticket) {
      return res.status(404).json({
        success: false,
        verificationStatus: 'INVALID',
        message: 'Invalid ticket — no matching QR code found',
      });
    }

    if (
      req.user.role !== 'ADMIN' &&
      ticket.event?.organizer?.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        verificationStatus: 'UNAUTHORIZED',
        message: 'This ticket belongs to another organizer’s event',
      });
    }

    if (ticket.status === 'CANCELLED') {
      return res.json({
        success: false,
        verificationStatus: 'CANCELLED',
        message: 'This ticket has been cancelled and is no longer valid',
        data: { ticket },
      });
    }

    if (ticket.status === 'USED') {
      return res.json({
        success: false,
        verificationStatus: 'ALREADY_USED',
        message: `Already checked in at ${new Date(ticket.checkedInAt).toLocaleString('en-IN')}`,
        data: { ticket },
      });
    }

    // Atomic check-in prevents race condition / duplicate scan
    const checkedIn = await Ticket.findOneAndUpdate(
      { _id: ticket._id, status: 'VALID' },
      { $set: { status: 'USED', checkedInAt: new Date(), checkedInBy: req.user._id } },
      { new: true }
    )
      .populate('event', 'title startDate venue')
      .populate('user', 'name email phone')
      .populate('booking', 'bookingRef')
      .populate('checkedInBy', 'name');

    if (!checkedIn) {
      return res.json({
        success: false,
        verificationStatus: 'ALREADY_USED',
        message: 'Ticket was already checked in',
        data: { ticket },
      });
    }

    res.json({
      success: true,
      verificationStatus: 'VALID',
      message: 'Valid Ticket — Entry verified!',
      data: { ticket: checkedIn },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get recent check-ins for organizer's events (or all for admin)
// @route   GET /api/tickets/check-ins
// @access  Private (ORGANIZER, ADMIN)
const getRecentCheckIns = async (req, res, next) => {
  try {
    let filter = { status: 'USED' };
    if (req.user.role !== 'ADMIN') {
      const myEvents = await Event.find({ organizer: req.user._id }).select('_id');
      filter.event = { $in: myEvents.map((e) => e._id) };
    }

    const checkIns = await Ticket.find(filter)
      .populate('event', 'title')
      .populate('user', 'name email')
      .populate('checkedInBy', 'name')
      .sort({ checkedInAt: -1 })
      .limit(20);

    res.json({ success: true, data: { checkIns } });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMyTickets,
  getBookingTickets,
  verifyAndCheckInTicket,
  getRecentCheckIns,
};
