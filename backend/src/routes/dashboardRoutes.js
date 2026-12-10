const express = require('express');
const {
  getUserDashboard,
  getOrganizerDashboard,
  getAdminDashboard,
  getOrganizerAnalytics,
  exportOrganizerBookings,
} = require('../controllers/dashboardController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/user', protect, authorize('USER', 'ADMIN'), getUserDashboard);
router.get('/organizer', protect, authorize('ORGANIZER', 'ADMIN'), getOrganizerDashboard);
router.get('/organizer/analytics', protect, authorize('ORGANIZER', 'ADMIN'), getOrganizerAnalytics);
router.get('/organizer/export', protect, authorize('ORGANIZER', 'ADMIN'), exportOrganizerBookings);
router.get('/admin', protect, authorize('ADMIN'), getAdminDashboard);

module.exports = router;
