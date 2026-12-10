const express = require('express');
const { body } = require('express-validator');
const {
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
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect, authorize('ADMIN'));

// Events moderation
router.get('/events', getAllEventsAdmin);
router.patch('/events/:id/approve', approveEvent);
router.patch('/events/:id/reject', rejectEvent);
router.patch('/events/:id/feature', toggleFeatureEvent);

// Users & Organizers management
router.get('/users', getUsersAdmin);
router.patch('/users/:id/toggle-status', toggleUserStatus);

// Category management
router.get('/categories', getCategoriesAdmin);
router.post(
  '/categories',
  [body('name').trim().notEmpty().withMessage('Category name is required')],
  validateRequest,
  createCategory
);
router.put('/categories/:id', updateCategory);

// Analytics & Reports
router.get('/analytics', getAdminAnalytics);
router.get('/export-bookings', exportAdminBookings);

module.exports = router;
