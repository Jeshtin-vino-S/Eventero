const Event = require('../models/Event');
const EventCategory = require('../models/EventCategory');
const User = require('../models/User');
const Booking = require('../models/Booking');
const ActivityLog = require('../models/ActivityLog');
const { notifyUser, logActivity } = require('../services/notificationService');

const slugify = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

// @desc    Get all events for Admin moderation
// @route   GET /api/admin/events
// @access  Private (ADMIN)
const getAllEventsAdmin = async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const filter = {};
    if (status && status !== 'ALL') filter.status = status;
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ title: regex }, { 'venue.city': regex }];
    }

    const events = await Event.find(filter)
      .populate('category', 'name slug')
      .populate('organizer', 'name email organizationName')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: { events } });
  } catch (error) {
    next(error);
  }
};

// @desc    Approve a submitted event
// @route   PATCH /api/admin/events/:id/approve
// @access  Private (ADMIN)
const approveEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    event.status = 'PUBLISHED';
    event.rejectionReason = '';
    if (typeof req.body?.isFeatured === 'boolean') {
      event.isFeatured = req.body.isFeatured;
    }
    await event.save();

    await notifyUser({
      userId: event.organizer,
      type: 'EVENT_APPROVED',
      title: 'Event Approved!',
      message: `Your event "${event.title}" has been approved and is now live.`,
      link: '/organizer/events',
    });
    await logActivity({
      actorId: req.user._id,
      action: 'EVENT_APPROVED',
      targetType: 'Event',
      targetId: event._id,
      details: event.title,
    });

    res.json({
      success: true,
      message: 'Event approved and published',
      data: { event },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reject a submitted event
// @route   PATCH /api/admin/events/:id/reject
// @access  Private (ADMIN)
const rejectEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    event.status = 'REJECTED';
    event.rejectionReason = req.body?.reason?.trim() || 'Does not meet platform guidelines';
    await event.save();

    await notifyUser({
      userId: event.organizer,
      type: 'EVENT_REJECTED',
      title: 'Event Needs Changes',
      message: `"${event.title}" was rejected: ${event.rejectionReason}`,
      link: '/organizer/events',
    });
    await logActivity({
      actorId: req.user._id,
      action: 'EVENT_REJECTED',
      targetType: 'Event',
      targetId: event._id,
      details: event.title,
    });

    res.json({
      success: true,
      message: 'Event rejected',
      data: { event },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle featured status on an event
// @route   PATCH /api/admin/events/:id/feature
// @access  Private (ADMIN)
const toggleFeatureEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }
    event.isFeatured = !event.isFeatured;
    await event.save();

    res.json({
      success: true,
      message: event.isFeatured ? 'Event marked as featured' : 'Event removed from featured',
      data: { event },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all users / organizers
// @route   GET /api/admin/users
// @access  Private (ADMIN)
const getUsersAdmin = async (req, res, next) => {
  try {
    const { role, search } = req.query;
    const filter = {};
    if (role && role !== 'ALL') filter.role = role;
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { organizationName: regex }];
    }

    const users = await User.find(filter).select('-password').sort({ createdAt: -1 });
    res.json({ success: true, data: { users } });
  } catch (error) {
    next(error);
  }
};

// @desc    Activate or deactivate a user/organizer
// @route   PATCH /api/admin/users/:id/toggle-status
// @access  Private (ADMIN)
const toggleUserStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'You cannot deactivate your own admin account' });
    }

    user.isActive = !user.isActive;
    await user.save();

    res.json({
      success: true,
      message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully`,
      data: { user },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all categories (including inactive)
// @route   GET /api/admin/categories
// @access  Private (ADMIN)
const getCategoriesAdmin = async (req, res, next) => {
  try {
    const categories = await EventCategory.find().sort({ name: 1 });
    res.json({ success: true, data: { categories } });
  } catch (error) {
    next(error);
  }
};

// @desc    Create event category
// @route   POST /api/admin/categories
// @access  Private (ADMIN)
const createCategory = async (req, res, next) => {
  try {
    const { name, description, icon } = req.body;
    const slug = slugify(name);

    const existing = await EventCategory.findOne({ $or: [{ name: name.trim() }, { slug }] });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Category already exists' });
    }

    const category = await EventCategory.create({
      name: name.trim(),
      slug,
      description: description?.trim() || '',
      icon: icon || 'Calendar',
    });

    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: { category },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update event category
// @route   PUT /api/admin/categories/:id
// @access  Private (ADMIN)
const updateCategory = async (req, res, next) => {
  try {
    const category = await EventCategory.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    const { name, description, icon, isActive } = req.body;
    if (name !== undefined) {
      category.name = name.trim();
      category.slug = slugify(name);
    }
    if (description !== undefined) category.description = description.trim();
    if (icon !== undefined) category.icon = icon;
    if (typeof isActive === 'boolean') category.isActive = isActive;

    await category.save();

    res.json({
      success: true,
      message: 'Category updated successfully',
      data: { category },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Admin revenue analytics & activity logs
// @route   GET /api/admin/analytics
// @access  Private (ADMIN)
const getAdminAnalytics = async (req, res, next) => {
  try {
    const [bookings, logs] = await Promise.all([
      Booking.find({ status: 'CONFIRMED' }).sort({ createdAt: 1 }),
      ActivityLog.find()
        .populate('actor', 'name role')
        .sort({ createdAt: -1 })
        .limit(12),
    ]);

    const byDate = {};
    for (const b of bookings) {
      const day = new Date(b.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      byDate[day] = byDate[day] || { date: day, revenue: 0, bookings: 0 };
      byDate[day].revenue += b.totalAmount || 0;
      byDate[day].bookings += 1;
    }

    res.json({
      success: true,
      data: {
        revenueTrend: Object.values(byDate),
        activityLogs: logs,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Export all platform bookings as CSV
// @route   GET /api/admin/export-bookings
// @access  Private (ADMIN)
const exportAdminBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find()
      .populate('event', 'title')
      .populate('user', 'name email')
      .sort({ createdAt: -1 });

    const header = 'BookingRef,Event,User,Email,TotalAmount,Discount,Status,CreatedAt\n';
    const rows = bookings
      .map((b) =>
        [
          b.bookingRef,
          `"${(b.event?.title || '').replace(/"/g, '""')}"`,
          `"${(b.user?.name || '').replace(/"/g, '""')}"`,
          b.user?.email || '',
          b.totalAmount,
          b.discountAmount || 0,
          b.status,
          new Date(b.createdAt).toISOString(),
        ].join(',')
      )
      .join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="eventora-platform-bookings.csv"');
    res.send(header + rows);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllEventsAdmin,
  approveEvent,
  rejectEvent,
  toggleFeatureEvent,
  getUsersAdmin,
  toggleUserStatus,
  getCategoriesAdmin,
  createCategory,
  updateCategory,
  getAdminAnalytics,
  exportAdminBookings,
};
