const express = require('express');
const { getEvents, getAllEventsAdmin, getEvent, createEvent, updateEvent, deleteEvent } = require('../controllers/eventController');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

// Public routes (but still need auth)
router.get('/', protect, getEvents);

// Admin only — get ALL events regardless of status
router.get('/admin/all', protect, adminOnly, getAllEventsAdmin);

router.get('/:id', protect, getEvent);

// Admin only routes
router.post('/', protect, adminOnly, createEvent);
router.patch('/:id', protect, adminOnly, updateEvent);
router.delete('/:id', protect, adminOnly, deleteEvent);

module.exports = router;
