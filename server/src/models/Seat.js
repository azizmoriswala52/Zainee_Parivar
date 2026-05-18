const mongoose = require('mongoose');

const seatSchema = new mongoose.Schema({
  forMiqaat: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true,
  },
  seatNumber: {
    type: String,
    required: true,
  },
  gender: {
    type: String,
    enum: ['Male', 'Female', 'RahatFemale'],
    required: true,
  },
  status: {
    type: String,
    enum: ['available', 'allocated'],
    default: 'available',
  },
  pass: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Pass',
    default: null,
  },
  itsNumber: {
    type: String,
    default: null,
  },
}, { timestamps: true });

// Ensure unique seat numbers per miqaat AND per gender section
seatSchema.index({ forMiqaat: 1, seatNumber: 1, gender: 1 }, { unique: true });

module.exports = mongoose.model('Seat', seatSchema);
