const express = require('express');
const { body } = require('express-validator');
const {
  uploadBannerImage,
  getMyEvents,
  getMyEventById,
  createEvent,
  updateEvent,
  submitEventForApproval,
  deleteEvent,
} = require('../controllers/organizerEventController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { uploadBanner } = require('../middleware/uploadMiddleware');
const validateRequest = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect, authorize('ORGANIZER', 'ADMIN'));

router.post('/upload-banner', uploadBanner.single('banner'), uploadBannerImage);

router.get('/', getMyEvents);
router.get('/:id', getMyEventById);

router.post(
  '/',
  [
    body('title').trim().notEmpty().withMessage('Event title is required'),
    body('description').trim().notEmpty().withMessage('Event description is required'),
    body('category').notEmpty().withMessage('Category is required'),
    body('venue.name').trim().notEmpty().withMessage('Venue name is required'),
    body('venue.address').trim().notEmpty().withMessage('Venue address is required'),
    body('venue.city').trim().notEmpty().withMessage('Venue city is required'),
    body('startDate').isISO8601().withMessage('Valid start date is required'),
    body('endDate').isISO8601().withMessage('Valid end date is required'),
    body('ticketTypes').isArray({ min: 1 }).withMessage('At least one ticket tier is required'),
  ],
  validateRequest,
  createEvent
);

router.put('/:id', updateEvent);
router.patch('/:id/submit', submitEventForApproval);
router.delete('/:id', deleteEvent);

module.exports = router;
