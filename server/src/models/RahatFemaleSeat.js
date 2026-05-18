const mongoose = require('mongoose');

const rahatFemaleSeatSchema = new mongoose.Schema({
  event: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true,
  },
  seatNumber: {
    type: String,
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
}, { timestamps: true });

// Ensure unique seat numbers per event for females
rahatFemaleSeatSchema.index({ event: 1, seatNumber: 1 }, { unique: true });

module.exports = mongoose.model('RahatFemaleSeat', rahatFemaleSeatSchema);
