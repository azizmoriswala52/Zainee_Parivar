const mongoose = require('mongoose');

const registrationSchema = new mongoose.Schema({
  event: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true,
  },
  registeredBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  memberIts: {
    type: String,
    required: true,
  },
  memberName: {
    type: String,
    required: true,
  },
  gender: {
    type: String,
    enum: ['Male', 'Female'],
  },
  age: {
    type: Number,
  },
  specialCase: {
    type: String,
    enum: ['No special case', 'Rahat block (chair have to be arrange by your own)'],
    default: 'No special case',
  },
  status: {
    type: String,
    enum: ['registered', 'waitlisted', 'allocated', 'cancelled'],
    default: 'registered',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// A single ITS can only have ONE registration per event
registrationSchema.index({ event: 1, memberIts: 1 }, { unique: true });

module.exports = mongoose.model('Registration', registrationSchema);
