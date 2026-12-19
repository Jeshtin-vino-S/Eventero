const crypto = require('crypto');
const mongoose = require('mongoose');
const Event = require('../models/Event');
const TicketType = require('../models/TicketType');
const Seat = require('../models/Seat');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Ticket = require('../models/Ticket');
const Coupon = require('../models/Coupon');
const { razorpayInstance, isRazorpayConfigured } = require('../config/razorpay');
const { ensureSeatsForEvent, releaseExpiredReservations } = require('../services/seatService');
const { generateTicketsForBooking } = require('../services/ticketService');
const { calculateDiscount } = require('./couponController');
const { notifyUser, logActivity } = require('../services/notificationService');
const { emitEventAvailability } = require('../sockets/socketServer');

const generateBookingRef = () => {
  const year = new Date().getFullYear();
  const rand = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `EVT${year}${rand}`;
};

// @desc    Get event ticket types and seat map (for RESERVED_SEATING)
// @route   GET /api/bookings/events/:eventId/seats
// @access  Public
const getEventSeats = async (req, res, next) => {
  try {
    await releaseExpiredReservations();

    const event = await Event.findOne({ _id: req.params.eventId, status: 'PUBLISHED' })
      .populate('category', 'name slug')
      .populate('organizer', 'name organizationName');

    if (!event) {
      return res.status(404).json({ success: false, message: 'Published event not found' });
    }

    const ticketTypes = await TicketType.find({ event: event._id }).sort({ price: 1 });
    const seats = await ensureSeatsForEvent(event);

    res.json({
      success: true,
      data: {
        event,
        ticketTypes,
        seats,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reserve seats/tickets & create Razorpay (or MOCK) payment order
// @route   POST /api/bookings/create-order
// @access  Private
const createBookingOrder = async (req, res, next) => {
  const session = await mongoose.startSession();
  try {
    await releaseExpiredReservations();

    const { eventId, seatIds = [], items = [], couponCode = '' } = req.body;
    const event = await Event.findOne({ _id: eventId, status: 'PUBLISHED' });
    if (!event) {
      return res.status(404).json({ success: false, message: 'Published event not found' });
    }

    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10-minute reservation hold
    let bookingItems = [];
    let reservedSeatIds = [];
    let seatLabels = [];
    let subtotal = 0;

    session.startTransaction();

    if (event.seatingType === 'RESERVED_SEATING') {
      if (!Array.isArray(seatIds) || seatIds.length === 0) {
        await session.abortTransaction();
        return res.status(400).json({ success: false, message: 'Please select at least one seat' });
      }
      if (seatIds.length > 10) {
        await session.abortTransaction();
        return res.status(400).json({ success: false, message: 'Maximum 10 seats allowed per booking' });
      }

      const seats = await Seat.find({ _id: { $in: seatIds }, event: event._id }).session(session);
      if (seats.length !== seatIds.length) {
        await session.abortTransaction();
        return res.status(400).json({ success: false, message: 'One or more selected seats are invalid' });
      }

      // Atomic conditional update prevents two users from reserving the same seat
      const seatUpdate = await Seat.updateMany(
        { _id: { $in: seatIds }, event: event._id, status: 'AVAILABLE' },
        { $set: { status: 'RESERVED', reservedBy: req.user._id, reservedUntil: expiresAt } },
        { session }
      );

      if (seatUpdate.modifiedCount !== seatIds.length) {
        await session.abortTransaction();
        return res.status(409).json({
          success: false,
          message: 'One or more selected seats were just reserved by another user. Please re-select.',
        });
      }

      // Group seats by ticketType and decrement TicketType.availableQuantity atomically
      const grouped = seats.reduce((acc, s) => {
        const key = s.ticketType.toString();
        acc[key] = acc[key] || { ticketTypeId: s.ticketType, name: s.tierName, quantity: 0, unitPrice: s.price };
        acc[key].quantity += 1;
        return acc;
      }, {});

      for (const g of Object.values(grouped)) {
        const updatedTier = await TicketType.findOneAndUpdate(
          { _id: g.ticketTypeId, event: event._id, availableQuantity: { $gte: g.quantity } },
          { $inc: { availableQuantity: -g.quantity } },
          { new: true, session }
        );
        if (!updatedTier) {
          await session.abortTransaction();
          return res.status(409).json({ success: false, message: `Insufficient ${g.name} tickets available` });
        }
        subtotal += g.unitPrice * g.quantity;
        bookingItems.push({
          ticketType: g.ticketTypeId,
          name: g.name,
          quantity: g.quantity,
          unitPrice: g.unitPrice,
        });
      }

      reservedSeatIds = seats.map((s) => s._id);
      seatLabels = seats.map((s) => s.label);
    } else {
      // GENERAL_ADMISSION
      if (!Array.isArray(items) || items.length === 0) {
        await session.abortTransaction();
        return res.status(400).json({ success: false, message: 'Please select at least one ticket' });
      }

      for (const reqItem of items) {
        const qty = Number(reqItem.quantity);
        if (!qty || qty < 1 || qty > 10) {
          await session.abortTransaction();
          return res.status(400).json({ success: false, message: 'Ticket quantity must be between 1 and 10' });
        }

        const updatedTier = await TicketType.findOneAndUpdate(
          { _id: reqItem.ticketTypeId, event: event._id, availableQuantity: { $gte: qty } },
          { $inc: { availableQuantity: -qty } },
          { new: true, session }
        );

        if (!updatedTier) {
          await session.abortTransaction();
          return res.status(409).json({ success: false, message: 'Selected ticket tier does not have enough availability' });
        }

        subtotal += updatedTier.price * qty;
        bookingItems.push({
          ticketType: updatedTier._id,
          name: updatedTier.name,
          quantity: qty,
          unitPrice: updatedTier.price,
        });
      }
    }

    const convenienceFee = subtotal > 0 ? Math.round(subtotal * 0.025) : 0;

    let appliedCouponCode = '';
    let discountAmount = 0;
    if (couponCode && couponCode.trim()) {
      const coupon = await Coupon.findOne({ code: couponCode.trim().toUpperCase() }).session(session);
      if (coupon && (!coupon.event || coupon.event.toString() === event._id.toString())) {
        const check = calculateDiscount(coupon, subtotal);
        if (check.valid) {
          appliedCouponCode = coupon.code;
          discountAmount = check.discount;
        }
      }
    }

    const totalAmount = Math.max(0, subtotal + convenienceFee - discountAmount);
    const bookingRef = generateBookingRef();

    const [booking] = await Booking.create(
      [
        {
          bookingRef,
          user: req.user._id,
          event: event._id,
          items: bookingItems,
          seats: reservedSeatIds,
          seatLabels,
          subtotal,
          convenienceFee,
          couponCode: appliedCouponCode,
          discountAmount,
          totalAmount,
          status: 'PENDING',
          expiresAt,
        },
      ],
      { session }
    );

    if (reservedSeatIds.length > 0) {
      await Seat.updateMany(
        { _id: { $in: reservedSeatIds } },
        { $set: { booking: booking._id } },
        { session }
      );
    }

    let paymentProvider = 'MOCK';
    let orderId = `mock_order_${bookingRef}_${Date.now()}`;

    if (isRazorpayConfigured() && totalAmount > 0) {
      try {
        const rzOrder = await razorpayInstance.orders.create({
          amount: Math.round(totalAmount * 100), // integer paise
          currency: 'INR',
          receipt: bookingRef,
        });
        paymentProvider = 'RAZORPAY';
        orderId = rzOrder.id;
      } catch (rzErr) {
        console.error('Razorpay orders.create failed:', {
          statusCode: rzErr.statusCode,
          error: rzErr.error,
          message: rzErr.message,
          keyPrefix: process.env.RAZORPAY_KEY_ID?.slice(0, 12),
        });
        throw rzErr;
      }
    }

    const [payment] = await Payment.create(
      [
        {
          booking: booking._id,
          user: req.user._id,
          provider: paymentProvider,
          orderId,
          amount: totalAmount,
          currency: 'INR',
          status: 'CREATED',
        },
      ],
      { session }
    );

    await session.commitTransaction();

    emitEventAvailability(event._id.toString(), { eventId: event._id.toString(), action: 'RESERVED' });

    res.status(201).json({
      success: true,
      message: 'Seats/tickets reserved for 10 minutes. Complete payment to confirm.',
      data: {
        booking,
        payment: {
          id: payment._id,
          provider: paymentProvider,
          orderId,
          amount: totalAmount,
          currency: 'INR',
          keyId: paymentProvider === 'RAZORPAY' ? process.env.RAZORPAY_KEY_ID : null,
        },
      },
    });
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    next(error);
  } finally {
    session.endSession();
  }
};

// @desc    Verify Razorpay (or MOCK) payment signature & confirm booking
// @route   POST /api/bookings/verify-payment
// @access  Private
const verifyPayment = async (req, res, next) => {
  const session = await mongoose.startSession();
  try {
    const { bookingId, orderId, paymentId, signature } = req.body;

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (booking.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized for this booking' });
    }

    // Prevent duplicate payment confirmation
    if (booking.status === 'CONFIRMED') {
      return res.json({
        success: true,
        message: 'Booking is already confirmed',
        data: { booking },
      });
    }

    if (booking.status !== 'PENDING' || booking.expiresAt <= new Date()) {
      await releaseExpiredReservations();
      return res.status(400).json({
        success: false,
        message: 'Reservation has expired or been cancelled. Please start a new booking.',
      });
    }

    const payment = await Payment.findOne({ booking: booking._id, orderId });
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment order not found' });
    }

    if (payment.status === 'PAID') {
      return res.status(400).json({ success: false, message: 'Payment already processed' });
    }

    if (payment.provider === 'RAZORPAY') {
      const expectedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(`${orderId}|${paymentId}`)
        .digest('hex');

      if (expectedSignature !== signature) {
        payment.status = 'FAILED';
        payment.failureReason = 'Invalid Razorpay signature';
        await payment.save();
        return res.status(400).json({ success: false, message: 'Payment signature verification failed' });
      }
    }

    session.startTransaction();

    payment.status = 'PAID';
    payment.paymentId = paymentId || `mock_pay_${Date.now()}`;
    payment.signature = signature || 'mock_verified_dev_only';
    await payment.save({ session });

    booking.status = 'CONFIRMED';
    booking.confirmedAt = new Date();
    await booking.save({ session });

    if (booking.seats && booking.seats.length > 0) {
      await Seat.updateMany(
        { _id: { $in: booking.seats }, booking: booking._id },
        { $set: { status: 'BOOKED', reservedUntil: null } },
        { session }
      );
    }

    let totalTicketsCount = 0;
    for (const item of booking.items) {
      totalTicketsCount += item.quantity;
      await TicketType.findByIdAndUpdate(
        item.ticketType,
        { $inc: { soldQuantity: item.quantity } },
        { session }
      );
    }

    await Event.findByIdAndUpdate(
      booking.event,
      { $inc: { ticketsSold: totalTicketsCount } },
      { session }
    );

    if (booking.couponCode) {
      await Coupon.findOneAndUpdate(
        { code: booking.couponCode },
        { $inc: { usedCount: 1 } },
        { session }
      );
    }

    const generatedTickets = await generateTicketsForBooking(booking, session);

    await session.commitTransaction();

    const populated = await Booking.findById(booking._id)
      .populate('event', 'title slug bannerUrl startDate endDate venue organizer')
      .populate('seats', 'label tierName');

    // Real-time availability & notifications
    emitEventAvailability(booking.event.toString(), { eventId: booking.event.toString(), action: 'CONFIRMED' });
    await notifyUser({
      userId: booking.user,
      type: 'BOOKING_CONFIRMED',
      title: 'Booking Confirmed!',
      message: `Your booking ${booking.bookingRef} for ${populated.event?.title} is confirmed.`,
      link: `/dashboard/tickets?bookingId=${booking._id}`,
    });
    if (populated.event?.organizer) {
      await notifyUser({
        userId: populated.event.organizer,
        type: 'NEW_BOOKING',
        title: 'New Ticket Booking',
        message: `${booking.bookingRef} booked ${totalTicketsCount} ticket(s) for ${populated.event.title}.`,
        link: '/organizer/dashboard',
      });
    }
    await logActivity({
      actorId: booking.user,
      action: 'BOOKING_CONFIRMED',
      targetType: 'Booking',
      targetId: booking._id,
      details: `${booking.bookingRef} — ₹${booking.totalAmount}`,
    });

    res.json({
      success: true,
      message: 'Payment verified and booking confirmed!',
      data: { booking: populated, tickets: generatedTickets, paymentProvider: payment.provider },
    });
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    next(error);
  } finally {
    session.endSession();
  }
};

// @desc    Handle failed/cancelled payment and release reserved seats immediately
// @route   POST /api/bookings/:id/payment-failed
// @access  Private
const handlePaymentFailure = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }
    if (booking.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    if (booking.status !== 'PENDING') {
      return res.status(400).json({ success: false, message: 'Booking is not pending' });
    }

    booking.status = 'FAILED';
    await booking.save();

    if (booking.seats && booking.seats.length > 0) {
      await Seat.updateMany(
        { _id: { $in: booking.seats }, booking: booking._id },
        { $set: { status: 'AVAILABLE', reservedBy: null, reservedUntil: null, booking: null } }
      );
    }

    for (const item of booking.items) {
      await TicketType.findByIdAndUpdate(item.ticketType, {
        $inc: { availableQuantity: item.quantity },
      });
    }

    await Payment.updateMany(
      { booking: booking._id, status: 'CREATED' },
      { $set: { status: 'FAILED', failureReason: req.body?.reason || 'Payment cancelled by user' } }
    );

    res.json({ success: true, message: 'Reservation released' });
  } catch (error) {
    next(error);
  }
};

// @desc    Get logged-in user's booking history
// @route   GET /api/bookings/my
// @access  Private
const getMyBookings = async (req, res, next) => {
  try {
    await releaseExpiredReservations();
    const bookings = await Booking.find({ user: req.user._id })
      .populate('event', 'title slug bannerUrl startDate endDate venue')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: { bookings } });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single booking details
// @route   GET /api/bookings/:id
// @access  Private
const getBookingById = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('event', 'title slug bannerUrl startDate endDate venue')
      .populate('seats', 'label tierName');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }
    if (req.user.role !== 'ADMIN' && booking.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const [payment, tickets] = await Promise.all([
      Payment.findOne({ booking: booking._id }).sort({ createdAt: -1 }),
      Ticket.find({ booking: booking._id }).sort({ createdAt: 1 }),
    ]);
    res.json({ success: true, data: { booking, payment, tickets } });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel an eligible confirmed booking
// @route   PATCH /api/bookings/:id/cancel
// @access  Private
const cancelBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id).populate('event', 'startDate');
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }
    if (booking.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    if (booking.status !== 'CONFIRMED') {
      return res.status(400).json({ success: false, message: 'Only confirmed bookings can be cancelled' });
    }
    if (new Date(booking.event.startDate) <= new Date()) {
      return res.status(400).json({ success: false, message: 'Cannot cancel bookings for past or ongoing events' });
    }

    booking.status = 'CANCELLED';
    booking.cancelledAt = new Date();
    booking.cancellationReason = req.body?.reason || 'Cancelled by user';
    await booking.save();

    if (booking.seats && booking.seats.length > 0) {
      await Seat.updateMany(
        { _id: { $in: booking.seats }, booking: booking._id },
        { $set: { status: 'AVAILABLE', reservedBy: null, reservedUntil: null, booking: null } }
      );
    }

    let totalTickets = 0;
    for (const item of booking.items) {
      totalTickets += item.quantity;
      await TicketType.findByIdAndUpdate(item.ticketType, {
        $inc: { availableQuantity: item.quantity, soldQuantity: -item.quantity },
      });
    }

    await Event.findByIdAndUpdate(booking.event._id, {
      $inc: { ticketsSold: -totalTickets },
    });

    await Payment.updateMany(
      { booking: booking._id, status: 'PAID' },
      { $set: { status: 'REFUNDED' } }
    );

    await Ticket.updateMany(
      { booking: booking._id },
      { $set: { status: 'CANCELLED' } }
    );

    res.json({ success: true, message: 'Booking cancelled and seats released', data: { booking } });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getEventSeats,
  createBookingOrder,
  verifyPayment,
  handlePaymentFailure,
  getMyBookings,
  getBookingById,
  cancelBooking,
};
