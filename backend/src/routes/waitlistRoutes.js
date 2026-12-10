const express = require('express');
const { joinWaitlist, getMyWaitlist } = require('../controllers/waitlistController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.get('/my', getMyWaitlist);
router.post('/:eventId', joinWaitlist);

module.exports = router;
