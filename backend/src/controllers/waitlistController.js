const Waitlist = require('../models/Waitlist');
const Event = require('../models/Event');

// @desc    Join waitlist for an event
// @route   POST /api/waitlist/:eventId
// @access  Private
const joinWaitlist = async (req, res, next) => {
  try {
    const event = await Event.findOne({ _id: req.params.eventId, status: 'PUBLISHED' });
    if (!event) {
      return res.status(404).json({ success: false, message: 'Published event not found' });
    }

    const existing = await Waitlist.findOne({ event: event._id, user: req.user._id });
    if (existing) {
      return res.json({
        success: true,
        message: 'You are already on the waitlist for this event',
        data: { waitlist: existing },
      });
    }

    const waitlist = await Waitlist.create({
      event: event._id,
      user: req.user._id,
      email: req.user.email,
      status: 'WAITING',
    });

    res.status(201).json({
      success: true,
      message: 'Added to waitlist! You will be notified if tickets open up.',
      data: { waitlist },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user's waitlist entries
// @route   GET /api/waitlist/my
// @access  Private
const getMyWaitlist = async (req, res, next) => {
  try {
    const entries = await Waitlist.find({ user: req.user._id })
      .populate('event', 'title slug bannerUrl startDate venue')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: { entries } });
  } catch (error) {
    next(error);
  }
};

module.exports = { joinWaitlist, getMyWaitlist };
