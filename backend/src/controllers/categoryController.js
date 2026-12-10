const EventCategory = require('../models/EventCategory');

// @desc    Get all active event categories
// @route   GET /api/categories
// @access  Public
const getCategories = async (req, res, next) => {
  try {
    const categories = await EventCategory.find({ isActive: true }).sort({ name: 1 });
    res.json({
      success: true,
      data: { categories },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getCategories };
