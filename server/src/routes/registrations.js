const express = require('express');
const { registerBatch, getMyFamilyRegistrations, cancelRegistration, getMyEvents, getEventRegistrations } = require('../controllers/registrationController');
const { protect, verifiedOnly, adminOnly } = require('../middleware/auth');

const router = express.Router();

router.post('/batch', protect, verifiedOnly, registerBatch);
router.get('/my-events', protect, getMyEvents);
router.get('/event/:eventId/my-family', protect, getMyFamilyRegistrations);
router.patch('/:id/cancel', protect, cancelRegistration);
router.get('/event/:eventId/all', protect, adminOnly, getEventRegistrations);

module.exports = router;
