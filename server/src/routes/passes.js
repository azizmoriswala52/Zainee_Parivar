const express = require('express');
const { bookPass, bookPassBatch, joinWaitlistBatch, getMyPasses, getEventPasses, cancelPass, cancelWaitlist } = require('../controllers/passController');
const { protect, adminOnly, verifiedOnly } = require('../middleware/auth');

const router = express.Router();

// User routes (verified only for booking)
router.post('/book', protect, verifiedOnly, bookPass);
router.post('/book-batch', protect, verifiedOnly, bookPassBatch);
router.post('/waitlist-batch', protect, verifiedOnly, joinWaitlistBatch);
router.get('/my', protect, getMyPasses);
router.patch('/:id/cancel', protect, cancelPass);
router.delete('/waitlist/:id', protect, cancelWaitlist);

// Admin routes
router.get('/event/:eventId', protect, adminOnly, getEventPasses);

module.exports = router;
