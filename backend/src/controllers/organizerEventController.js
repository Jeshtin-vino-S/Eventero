const crypto = require('crypto');
const Event = require('../models/Event');
const EventCategory = require('../models/EventCategory');
const TicketType = require('../models/TicketType');
const { uploadEventBanner } = require('../services/uploadService');
const { notifyAdmins, logActivity } = require('../services/notificationService');

const slugify = (text) =>
  `${text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')}-${crypto.randomBytes(3).toString('hex')}`;

const computeEventMetrics = (ticketTypes) => {
  if (!ticketTypes || ticketTypes.length === 0) {
    return { minPrice: 0, maxPrice: 0, totalCapacity: 0 };
  }
  const prices = ticketTypes.map((t) => Number(t.price));
  const totalCapacity = ticketTypes.reduce((sum, t) => sum + Number(t.totalQuantity), 0);
  return {
    minPrice: Math.min(...prices),
    maxPrice: Math.max(...prices),
    totalCapacity,
  };
};

// @desc    Upload event banner image (Cloudinary or local fallback)
// @route   POST /api/organizer/events/upload-banner
// @access  Private (ORGANIZER, ADMIN)
const uploadBannerImage = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please select an image file to upload' });
    }
    const result = await uploadEventBanner(req.file);
    res.status(201).json({
      success: true,
      message: 'Banner uploaded successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get organizer's own events
// @route   GET /api/organizer/events
// @access  Private (ORGANIZER, ADMIN)
const getMyEvents = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = req.user.role === 'ADMIN' ? {} : { organizer: req.user._id };
    if (status && status !== 'ALL') {
      filter.status = status;
    }

    const events = await Event.find(filter)
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .lean();

    const eventIds = events.map((e) => e._id);
    const ticketTypes = await TicketType.find({ event: { $in: eventIds } }).sort({ price: 1 }).lean();

    const ticketMap = ticketTypes.reduce((acc, tt) => {
      const key = tt.event.toString();
      acc[key] = acc[key] || [];
      acc[key].push(tt);
      return acc;
    }, {});

    const enriched = events.map((ev) => ({
      ...ev,
      ticketTypes: ticketMap[ev._id.toString()] || [],
    }));

    res.json({
      success: true,
      data: { events: enriched },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single organizer event by ID
// @route   GET /api/organizer/events/:id
// @access  Private (ORGANIZER, ADMIN)
const getMyEventById = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id).populate('category', 'name slug');
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    if (req.user.role !== 'ADMIN' && event.organizer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You do not own this event' });
    }

    const ticketTypes = await TicketType.find({ event: event._id }).sort({ price: 1 });

    res.json({
      success: true,
      data: { event, ticketTypes },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new event with ticket categories
// @route   POST /api/organizer/events
// @access  Private (ORGANIZER, ADMIN)
const createEvent = async (req, res, next) => {
  try {
    const {
      title,
      description,
      category,
      bannerUrl,
      venue,
      startDate,
      endDate,
      seatingType,
      ticketTypes,
      submitForApproval = true,
    } = req.body;

    const categoryDoc = await EventCategory.findById(category);
    if (!categoryDoc) {
      return res.status(400).json({ success: false, message: 'Invalid event category' });
    }

    if (new Date(endDate) <= new Date(startDate)) {
      return res.status(400).json({ success: false, message: 'End date/time must be after start date/time' });
    }

    if (!Array.isArray(ticketTypes) || ticketTypes.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one ticket category is required' });
    }

    const metrics = computeEventMetrics(ticketTypes);

    const event = await Event.create({
      title: title.trim(),
      slug: slugify(title),
      description: description.trim(),
      organizer: req.user._id,
      category: categoryDoc._id,
      bannerUrl: bannerUrl || undefined,
      venue,
      startDate,
      endDate,
      seatingType: seatingType || 'GENERAL_ADMISSION',
      status: submitForApproval ? 'PENDING_APPROVAL' : 'DRAFT',
      ...metrics,
    });

    const createdTickets = await TicketType.insertMany(
      ticketTypes.map((tt) => ({
        event: event._id,
        name: tt.name,
        description: tt.description || '',
        price: Number(tt.price),
        totalQuantity: Number(tt.totalQuantity),
        availableQuantity: Number(tt.totalQuantity),
        soldQuantity: 0,
        perks: Array.isArray(tt.perks) ? tt.perks : [],
      }))
    );

    res.status(201).json({
      success: true,
      message: submitForApproval
        ? 'Event created and submitted for admin approval'
        : 'Event saved as draft',
      data: { event, ticketTypes: createdTickets },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update own event & ticket categories
// @route   PUT /api/organizer/events/:id
// @access  Private (ORGANIZER, ADMIN)
const updateEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    if (req.user.role !== 'ADMIN' && event.organizer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You do not own this event' });
    }

    const {
      title,
      description,
      category,
      bannerUrl,
      venue,
      startDate,
      endDate,
      seatingType,
      ticketTypes,
      submitForApproval,
    } = req.body;

    if (startDate && endDate && new Date(endDate) <= new Date(startDate)) {
      return res.status(400).json({ success: false, message: 'End date/time must be after start date/time' });
    }

    if (title) event.title = title.trim();
    if (description) event.description = description.trim();
    if (category) event.category = category;
    if (bannerUrl) event.bannerUrl = bannerUrl;
    if (venue) event.venue = venue;
    if (startDate) event.startDate = startDate;
    if (endDate) event.endDate = endDate;
    if (seatingType) event.seatingType = seatingType;

    if (Array.isArray(ticketTypes) && ticketTypes.length > 0) {
      const existingTickets = await TicketType.find({ event: event._id });
      const existingByName = existingTickets.reduce((acc, t) => {
        acc[t.name] = t;
        return acc;
      }, {});

      const incomingNames = new Set(ticketTypes.map((t) => t.name));

      // Remove tiers that were removed (only if 0 sold)
      for (const old of existingTickets) {
        if (!incomingNames.has(old.name)) {
          if (old.soldQuantity > 0) {
            return res.status(400).json({
              success: false,
              message: `Cannot remove ${old.name} ticket tier because ${old.soldQuantity} tickets have already been sold`,
            });
          }
          await old.deleteOne();
        }
      }

      // Upsert incoming tiers while preserving soldQuantity
      for (const tt of ticketTypes) {
        const existing = existingByName[tt.name];
        const newTotal = Number(tt.totalQuantity);
        if (existing) {
          if (newTotal < existing.soldQuantity) {
            return res.status(400).json({
              success: false,
              message: `${tt.name} quantity cannot be less than sold tickets (${existing.soldQuantity})`,
            });
          }
          existing.description = tt.description || '';
          existing.price = Number(tt.price);
          existing.totalQuantity = newTotal;
          existing.availableQuantity = newTotal - existing.soldQuantity;
          existing.perks = Array.isArray(tt.perks) ? tt.perks : [];
          await existing.save();
        } else {
          await TicketType.create({
            event: event._id,
            name: tt.name,
            description: tt.description || '',
            price: Number(tt.price),
            totalQuantity: newTotal,
            availableQuantity: newTotal,
            soldQuantity: 0,
            perks: Array.isArray(tt.perks) ? tt.perks : [],
          });
        }
      }

      const updatedTickets = await TicketType.find({ event: event._id });
      const metrics = computeEventMetrics(updatedTickets);
      event.minPrice = metrics.minPrice;
      event.maxPrice = metrics.maxPrice;
      event.totalCapacity = metrics.totalCapacity;
    }

    if (submitForApproval) {
      event.status = 'PENDING_APPROVAL';
      event.rejectionReason = '';
    }

    await event.save();
    const finalTickets = await TicketType.find({ event: event._id }).sort({ price: 1 });

    res.json({
      success: true,
      message: 'Event updated successfully',
      data: { event, ticketTypes: finalTickets },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Submit draft or rejected event for admin approval
// @route   PATCH /api/organizer/events/:id/submit
// @access  Private (ORGANIZER, ADMIN)
const submitEventForApproval = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    if (req.user.role !== 'ADMIN' && event.organizer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You do not own this event' });
    }

    const ticketCount = await TicketType.countDocuments({ event: event._id });
    if (ticketCount === 0) {
      return res.status(400).json({ success: false, message: 'Add at least one ticket tier before submitting' });
    }

    event.status = 'PENDING_APPROVAL';
    event.rejectionReason = '';
    await event.save();

    await notifyAdmins({
      type: 'EVENT_SUBMITTED',
      title: 'New Event Pending Approval',
      message: `${event.title} was submitted for approval.`,
      link: '/admin/events',
    });
    await logActivity({
      actorId: req.user._id,
      action: 'EVENT_SUBMITTED',
      targetType: 'Event',
      targetId: event._id,
      details: event.title,
    });

    res.json({
      success: true,
      message: 'Event submitted for admin approval',
      data: { event },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete own event
// @route   DELETE /api/organizer/events/:id
// @access  Private (ORGANIZER, ADMIN)
const deleteEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    if (req.user.role !== 'ADMIN' && event.organizer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You do not own this event' });
    }

    if (event.ticketsSold > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete an event with sold tickets. Cancel it instead.',
      });
    }

    await TicketType.deleteMany({ event: event._id });
    await event.deleteOne();

    res.json({
      success: true,
      message: 'Event deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  uploadBannerImage,
  getMyEvents,
  getMyEventById,
  createEvent,
  updateEvent,
  submitEventForApproval,
  deleteEvent,
};
