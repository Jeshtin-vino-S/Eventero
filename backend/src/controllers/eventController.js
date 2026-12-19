const mongoose = require('mongoose');
const Event = require('../models/Event');
const EventCategory = require('../models/EventCategory');
const TicketType = require('../models/TicketType');
const User = require('../models/User');

// @desc    Get public platform stats from database
// @route   GET /api/events/stats
// @access  Public
const getPublicStats = async (req, res, next) => {
  try {
    const [publishedEvents, totalUsers, totalCategories] = await Promise.all([
      Event.countDocuments({ status: 'PUBLISHED', endDate: { $gte: new Date() } }),
      User.countDocuments({ role: 'USER', isActive: true }),
      EventCategory.countDocuments({ isActive: true }),
    ]);

    res.json({
      success: true,
      data: {
        publishedEvents,
        totalUsers,
        totalCategories,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all published events with search & filters
// @route   GET /api/events
// @access  Public
const getPublishedEvents = async (req, res, next) => {
  try {
    const {
      search,
      category,
      location,
      dateFrom,
      dateTo,
      minPrice,
      maxPrice,
      featured,
      sort = 'date_asc',
      page = 1,
      limit = 12,
    } = req.query;

    const filter = { status: 'PUBLISHED', endDate: { $gte: new Date() } };

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { title: regex },
        { description: regex },
        { 'venue.name': regex },
        { 'venue.city': regex },
      ];
    }

    if (category && category !== 'all') {
      if (mongoose.Types.ObjectId.isValid(category)) {
        filter.category = category;
      } else {
        const catDoc = await EventCategory.findOne({ slug: category.toLowerCase() });
        if (catDoc) {
          filter.category = catDoc._id;
        } else {
          return res.json({
            success: true,
            data: {
              events: [],
              pagination: { page: Number(page), limit: Number(limit), total: 0, pages: 0 },
            },
          });
        }
      }
    }

    if (location && location.trim()) {
      const locRegex = new RegExp(location.trim(), 'i');
      filter.$and = filter.$and || [];
      filter.$and.push({
        $or: [{ 'venue.city': locRegex }, { 'venue.state': locRegex }, { 'venue.country': locRegex }],
      });
    }

    if (dateFrom || dateTo) {
      filter.startDate = {};
      if (dateFrom) filter.startDate.$gte = new Date(dateFrom);
      if (dateTo) {
        const end = new Date(dateTo);
        end.setHours(23, 59, 59, 999);
        filter.startDate.$lte = end;
      }
    }

    if (minPrice !== undefined && minPrice !== '') {
      filter.minPrice = { ...(filter.minPrice || {}), $gte: Number(minPrice) };
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      filter.minPrice = { ...(filter.minPrice || {}), $lte: Number(maxPrice) };
    }

    if (featured === 'true') {
      filter.isFeatured = true;
    }

    const sortOptions = {
      date_asc: { startDate: 1 },
      date_desc: { startDate: -1 },
      price_asc: { minPrice: 1 },
      price_desc: { minPrice: -1 },
      newest: { createdAt: -1 },
    };

    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.min(50, Math.max(1, Number(limit)));
    const skip = (pageNum - 1) * limitNum;

    const [events, total] = await Promise.all([
      Event.find(filter)
        .populate('category', 'name slug icon')
        .populate('organizer', 'name organizationName')
        .sort(sortOptions[sort] || sortOptions.date_asc)
        .skip(skip)
        .limit(limitNum),
      Event.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        events,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          pages: Math.ceil(total / limitNum),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single published event details + ticket types
// @route   GET /api/events/:id
// @access  Public
const getEventById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const query = mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { slug: id.toLowerCase() };

    const event = await Event.findOne({ ...query, status: 'PUBLISHED', endDate: { $gte: new Date() } })
      .populate('category', 'name slug icon')
      .populate('organizer', 'name organizationName email');

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found or not published',
      });
    }

    const ticketTypes = await TicketType.find({ event: event._id }).sort({ price: 1 });

    res.json({
      success: true,
      data: {
        event,
        ticketTypes,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPublicStats,
  getPublishedEvents,
  getEventById,
};
