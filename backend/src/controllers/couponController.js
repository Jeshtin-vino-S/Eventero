const Coupon = require('../models/Coupon');

const calculateDiscount = (coupon, subtotal) => {
  if (!coupon || !coupon.isActive) return { valid: false, message: 'Coupon is inactive' };
  if (new Date(coupon.expiresAt) <= new Date()) return { valid: false, message: 'Coupon has expired' };
  if (coupon.usedCount >= coupon.usageLimit) return { valid: false, message: 'Coupon usage limit reached' };
  if (subtotal < coupon.minOrderAmount) {
    return {
      valid: false,
      message: `Minimum order amount of ₹${coupon.minOrderAmount} required for this coupon`,
    };
  }

  let discount =
    coupon.discountType === 'PERCENTAGE'
      ? Math.round((subtotal * coupon.discountValue) / 100)
      : coupon.discountValue;

  if (coupon.maxDiscount && discount > coupon.maxDiscount) {
    discount = coupon.maxDiscount;
  }
  discount = Math.min(discount, subtotal);

  return { valid: true, discount };
};

// @desc    Validate a coupon code for an order
// @route   POST /api/coupons/validate
// @access  Private
const validateCoupon = async (req, res, next) => {
  try {
    const { code, eventId, subtotal } = req.body;
    if (!code) {
      return res.status(400).json({ success: false, message: 'Coupon code is required' });
    }

    const coupon = await Coupon.findOne({ code: code.trim().toUpperCase() });
    if (!coupon) {
      return res.status(404).json({ success: false, message: 'Invalid coupon code' });
    }

    if (coupon.event && eventId && coupon.event.toString() !== eventId.toString()) {
      return res.status(400).json({ success: false, message: 'Coupon is not valid for this event' });
    }

    const check = calculateDiscount(coupon, Number(subtotal || 0));
    if (!check.valid) {
      return res.status(400).json({ success: false, message: check.message });
    }

    res.json({
      success: true,
      message: `Coupon applied! You save ₹${check.discount}`,
      data: {
        code: coupon.code,
        discountAmount: check.discount,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get coupons (Admin sees all, Organizer sees own)
// @route   GET /api/coupons
// @access  Private (ORGANIZER, ADMIN)
const getCoupons = async (req, res, next) => {
  try {
    const filter = req.user.role === 'ADMIN' ? {} : { createdBy: req.user._id };
    const coupons = await Coupon.find(filter)
      .populate('event', 'title')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: { coupons } });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new coupon
// @route   POST /api/coupons
// @access  Private (ORGANIZER, ADMIN)
const createCoupon = async (req, res, next) => {
  try {
    const { code, discountType, discountValue, maxDiscount, minOrderAmount, usageLimit, expiresAt, event } =
      req.body;

    const existing = await Coupon.findOne({ code: code.trim().toUpperCase() });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Coupon code already exists' });
    }

    const coupon = await Coupon.create({
      code: code.trim().toUpperCase(),
      discountType,
      discountValue: Number(discountValue),
      maxDiscount: maxDiscount ? Number(maxDiscount) : null,
      minOrderAmount: Number(minOrderAmount || 0),
      usageLimit: Number(usageLimit || 100),
      expiresAt,
      event: event || null,
      createdBy: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: 'Coupon created successfully',
      data: { coupon },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle coupon active status
// @route   PATCH /api/coupons/:id/toggle
// @access  Private (ORGANIZER, ADMIN)
const toggleCoupon = async (req, res, next) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) {
      return res.status(404).json({ success: false, message: 'Coupon not found' });
    }
    if (req.user.role !== 'ADMIN' && coupon.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    coupon.isActive = !coupon.isActive;
    await coupon.save();

    res.json({
      success: true,
      message: `Coupon ${coupon.isActive ? 'activated' : 'disabled'}`,
      data: { coupon },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  calculateDiscount,
  validateCoupon,
  getCoupons,
  createCoupon,
  toggleCoupon,
};
