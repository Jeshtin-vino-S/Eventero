const Event = require('../models/Event');
const EventCategory = require('../models/EventCategory');
const User = require('../models/User');
const Booking = require('../models/Booking');

// @desc    Get User dashboard summary
// @route   GET /api/dashboard/user
// @access  Private (USER)
const getUserDashboard = async (req, res, next) => {
  try {
    const [upcomingEvents, confirmedBookings] = await Promise.all([
      Event.find({
        status: 'PUBLISHED',
        startDate: { $gte: new Date() },
      })
        .populate('category', 'name slug')
        .sort({ startDate: 1 })
        .limit(4),
      Booking.find({ user: req.user._id, status: 'CONFIRMED' }),
    ]);

    const totalSpent = confirmedBookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);

    res.json({
      success: true,
      data: {
        stats: {
          totalBookings: confirmedBookings.length,
          upcomingTickets: confirmedBookings.reduce(
            (sum, b) => sum + b.items.reduce((s, i) => s + i.quantity, 0),
            0
          ),
          totalSpent,
        },
        upcomingEvents,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Organizer dashboard summary
// @route   GET /api/dashboard/organizer
// @access  Private (ORGANIZER)
const getOrganizerDashboard = async (req, res, next) => {
  try {
    const events = await Event.find({ organizer: req.user._id })
      .populate('category', 'name slug')
      .sort({ createdAt: -1 });

    const eventIds = events.map((e) => e._id);
    const confirmedBookings = await Booking.find({
      event: { $in: eventIds },
      status: 'CONFIRMED',
    });

    const totalRevenue = confirmedBookings.reduce((sum, b) => sum + (b.subtotal || 0), 0);

    const stats = events.reduce(
      (acc, ev) => {
        acc.totalEvents += 1;
        acc.totalCapacity += ev.totalCapacity || 0;
        acc.ticketsSold += ev.ticketsSold || 0;
        if (ev.status === 'PUBLISHED') acc.publishedEvents += 1;
        if (ev.status === 'PENDING_APPROVAL') acc.pendingEvents += 1;
        if (ev.status === 'REJECTED') acc.rejectedEvents += 1;
        return acc;
      },
      {
        totalEvents: 0,
        publishedEvents: 0,
        pendingEvents: 0,
        rejectedEvents: 0,
        totalCapacity: 0,
        ticketsSold: 0,
        totalRevenue,
      }
    );

    res.json({
      success: true,
      data: {
        stats,
        events,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Admin dashboard summary
// @route   GET /api/dashboard/admin
// @access  Private (ADMIN)
const getAdminDashboard = async (req, res, next) => {
  try {
    const [
      totalUsers,
      totalOrganizers,
      totalEvents,
      publishedEvents,
      pendingApprovals,
      totalCategories,
      confirmedBookings,
      recentUsers,
      recentEvents,
    ] = await Promise.all([
      User.countDocuments({ role: 'USER' }),
      User.countDocuments({ role: 'ORGANIZER' }),
      Event.countDocuments(),
      Event.countDocuments({ status: 'PUBLISHED' }),
      Event.countDocuments({ status: 'PENDING_APPROVAL' }),
      EventCategory.countDocuments({ isActive: true }),
      Booking.find({ status: 'CONFIRMED' }),
      User.find().select('-password').sort({ createdAt: -1 }).limit(5),
      Event.find()
        .populate('category', 'name')
        .populate('organizer', 'name organizationName')
        .sort({ createdAt: -1 })
        .limit(6),
    ]);

    const platformRevenue = confirmedBookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);

    res.json({
      success: true,
      data: {
        stats: {
          totalUsers,
          totalOrganizers,
          totalEvents,
          publishedEvents,
          pendingApprovals,
          totalCategories,
          platformRevenue,
        },
        recentUsers,
        recentEvents,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Organizer analytics (time series + top event)
// @route   GET /api/dashboard/organizer/analytics
// @access  Private (ORGANIZER, ADMIN)
const getOrganizerAnalytics = async (req, res, next) => {
  try {
    const events = await Event.find({ organizer: req.user._id }).sort({ ticketsSold: -1 });
    const eventIds = events.map((e) => e._id);
    const bookings = await Booking.find({
      event: { $in: eventIds },
      status: 'CONFIRMED',
    }).sort({ createdAt: 1 });

    const byDate = {};
    for (const b of bookings) {
      const day = new Date(b.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      byDate[day] = byDate[day] || { date: day, tickets: 0, revenue: 0 };
      const qty = b.items.reduce((s, i) => s + i.quantity, 0);
      byDate[day].tickets += qty;
      byDate[day].revenue += b.subtotal || 0;
    }

    res.json({
      success: true,
      data: {
        salesTrend: Object.values(byDate),
        topEvent: events[0] || null,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Export organizer bookings as CSV
// @route   GET /api/dashboard/organizer/export
// @access  Private (ORGANIZER, ADMIN)
const exportOrganizerBookings = async (req, res, next) => {
  try {
    const events = await Event.find({ organizer: req.user._id }).select('_id');
    const bookings = await Booking.find({ event: { $in: events.map((e) => e._id) } })
      .populate('event', 'title')
      .populate('user', 'name email')
      .sort({ createdAt: -1 });

    const header = 'BookingRef,Event,Attendee,Email,Tickets,Subtotal,TotalAmount,Status,CreatedAt\n';
    const rows = bookings
      .map((b) => {
        const qty = b.items.reduce((s, i) => s + i.quantity, 0);
        return [
          b.bookingRef,
          `"${(b.event?.title || '').replace(/"/g, '""')}"`,
          `"${(b.user?.name || '').replace(/"/g, '""')}"`,
          b.user?.email || '',
          qty,
          b.subtotal,
          b.totalAmount,
          b.status,
          new Date(b.createdAt).toISOString(),
        ].join(',');
      })
      .join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="eventora-organizer-bookings.csv"');
    res.send(header + rows);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getUserDashboard,
  getOrganizerDashboard,
  getAdminDashboard,
  getOrganizerAnalytics,
  exportOrganizerBookings,
};
