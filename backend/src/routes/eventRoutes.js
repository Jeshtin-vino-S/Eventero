const express = require('express');
const { getPublicStats, getPublishedEvents, getEventById } = require('../controllers/eventController');

const router = express.Router();

router.get('/stats', getPublicStats);
router.get('/', getPublishedEvents);
router.get('/:id', getEventById);

module.exports = router;
