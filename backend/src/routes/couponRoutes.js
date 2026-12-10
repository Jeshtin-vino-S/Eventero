const express = require('express');
const { body } = require('express-validator');
const { validateCoupon, getCoupons, createCoupon, toggleCoupon } = require('../controllers/couponController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);
router.post('/validate', validateCoupon);

router.get('/', authorize('ORGANIZER', 'ADMIN'), getCoupons);
router.post(
  '/',
  authorize('ORGANIZER', 'ADMIN'),
  [
    body('code').trim().notEmpty().withMessage('Coupon code is required'),
    body('discountType').isIn(['PERCENTAGE', 'FLAT']).withMessage('Discount type must be PERCENTAGE or FLAT'),
    body('discountValue').isFloat({ min: 1 }).withMessage('Discount value must be at least 1'),
    body('expiresAt').isISO8601().withMessage('Valid expiry date is required'),
  ],
  validateRequest,
  createCoupon
);
router.patch('/:id/toggle', authorize('ORGANIZER', 'ADMIN'), toggleCoupon);

module.exports = router;
