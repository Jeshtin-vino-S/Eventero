const express = require('express');
const {
  getEventSeats,
  createBookingOrder,
  verifyPayment,
  handlePaymentFailure,
  getMyBookings,
  getBookingById,
  cancelBooking,
} = require('../controllers/bookingController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/events/:eventId/seats', getEventSeats);

router.use(protect);
router.post('/create-order', createBookingOrder);
router.post('/verify-payment', verifyPayment);
router.post('/:id/payment-failed', handlePaymentFailure);
router.get('/my', getMyBookings);
router.get('/:id', getBookingById);
router.patch('/:id/cancel', cancelBooking);

module.exports = router;
