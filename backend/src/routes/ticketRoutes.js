const express = require('express');
const {
  getMyTickets,
  getBookingTickets,
  verifyAndCheckInTicket,
  getRecentCheckIns,
} = require('../controllers/ticketController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/my', getMyTickets);
router.get('/booking/:bookingId', getBookingTickets);

router.post('/verify', authorize('ORGANIZER', 'ADMIN'), verifyAndCheckInTicket);
router.get('/check-ins', authorize('ORGANIZER', 'ADMIN'), getRecentCheckIns);

module.exports = router;
