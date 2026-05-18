const mongoose = require('mongoose');

const waitlistSchema = new mongoose.Schema({
  event: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true,
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  registration: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Registration',
    required: true,
  },
  gender: {
    type: String,
    enum: ['Male', 'Female'],
    required: true,
  },
  block: {
    type: String,
    enum: ['General', 'Rahat Block'],
    default: 'General',
  },
  queueNumber: {
    type: Number,
    required: true,
  },
}, { timestamps: true });

// Ensure a registration can only be waitlisted once per event
waitlistSchema.index({ event: 1, registration: 1 }, { unique: true });

module.exports = mongoose.model('Waitlist', waitlistSchema);
