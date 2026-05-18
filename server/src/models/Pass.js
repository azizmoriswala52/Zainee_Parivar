const mongoose = require('mongoose');

const passSchema = new mongoose.Schema({
  event: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: [true, 'Event is required'],
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User is required'],
  },
  registration: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Registration',
    required: [true, 'Registration is required'],
  },
  block: {
    type: String,
    default: 'General',
  },
  venue: {
    type: String,
    required: false,
    default: '',
  },
  age: {
    type: Number,
  },
  gender: {
    type: String,
    enum: ['Male', 'Female'],
  },
  cancellationReason: {
    type: String,
    default: '',
  },
  seatNumber: {
    type: String,
    required: [true, 'Seat number is required'],
  },
  passType: {
    type: String,
    enum: ['General', 'VIP', 'Family'],
    default: 'General',
  },
  status: {
    type: String,
    enum: ['booked', 'cancelled'],
    default: 'booked',
  },
  passCode: {
    type: String,
    unique: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Generate unique pass code before saving
passSchema.pre('save', function (next) {
  if (this.isNew && !this.passCode) {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 8);
    this.passCode = `ZP-${timestamp}-${random}`.toUpperCase();
  }
  next();
});

module.exports = mongoose.model('Pass', passSchema);
