const mongoose = require('mongoose');

const seatRowSchema = new mongoose.Schema({
  prefix: { type: String, required: true, trim: true },  // e.g. 'A'
  from: { type: Number, required: true, min: 1 },         // e.g. 1
  to: { type: Number, required: true, min: 1 },           // e.g. 50
}, { _id: false });

const eventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Miqaat title is required'],
    trim: true,
  },
  description: {
    type: String,
    trim: true,
    default: '',
  },
  instructions: {
    type: String,
    default: '',
  },
  strictDetails: {
    type: String,
    default: '',
  },

  // --- Date & Time (ranges) ---
  dateFrom: {
    type: Date,
    required: [true, 'Start date is required'],
  },
  dateEnd: {
    type: Date,
    required: [true, 'End date is required'],
  },
  timeFrom: {
    type: String,
    default: '',
  },
  timeEnd: {
    type: String,
    default: '',
  },

  // --- Venue ---
  venue: {
    type: String,
    default: '',
  },

  // --- Gender-segregated seating ---
  maleSeating: [seatRowSchema],
  femaleSeating: [seatRowSchema],
  rahatFemaleSeating: [seatRowSchema],
  maleTotalSeats: {
    type: Number,
    default: 0,
  },
  femaleTotalSeats: {
    type: Number,
    default: 0,
  },
  rahatFemaleTotalSeats: {
    type: Number,
    default: 0,
  },
  availableMaleSeats: {
    type: Number,
    default: 0,
  },
  availableFemaleSeats: {
    type: Number,
    default: 0,
  },
  availableRahatFemaleSeats: {
    type: Number,
    default: 0,
  },
  totalSeats: {
    type: Number,
    default: 0,
  },

  // --- Pass allocation window ---
  passAllocationDateFrom: {
    type: Date,
  },
  passAllocationDateEnd: {
    type: Date,
  },
  passAllocationTimeFrom: {
    type: String,
    default: '',
  },
  passAllocationTimeEnd: {
    type: String,
    default: '',
  },

  // --- Status ---
  miqaatStatus: {
    type: String,
    enum: ['staging', 'production'],
    default: 'staging',
  },
  isActive: {
    type: Boolean,
    default: true,
  },

  // --- Banner ---
  bannerImage: {
    type: String,
    default: '',
  },

  // --- Metadata ---
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Helper: calculate total seats from seating rows
function calcSeats(rows) {
  if (!rows || rows.length === 0) return 0;
  return rows.reduce((sum, row) => sum + (row.to - row.from + 1), 0);
}

// Auto-calculate seat totals before save
eventSchema.pre('save', function (next) {
  const isNew = this.isNew;
  
  const oldMaleTotal = this.maleTotalSeats || 0;
  const oldFemaleTotal = this.femaleTotalSeats || 0;
  const oldRahatFemaleTotal = this.rahatFemaleTotalSeats || 0;

  this.maleTotalSeats = calcSeats(this.maleSeating);
  this.femaleTotalSeats = calcSeats(this.femaleSeating);
  this.rahatFemaleTotalSeats = calcSeats(this.rahatFemaleSeating);
  this.totalSeats = this.maleTotalSeats + this.femaleTotalSeats + this.rahatFemaleTotalSeats;

  // Initialize available seats
  if (isNew) {
    this.availableMaleSeats = this.maleTotalSeats;
    this.availableFemaleSeats = this.femaleTotalSeats;
    this.availableRahatFemaleSeats = this.rahatFemaleTotalSeats;
  } else {
    // If seats were added, adjust the available seats accordingly
    if (this.maleTotalSeats > oldMaleTotal) {
      this.availableMaleSeats += (this.maleTotalSeats - oldMaleTotal);
    }
    if (this.femaleTotalSeats > oldFemaleTotal) {
      this.availableFemaleSeats += (this.femaleTotalSeats - oldFemaleTotal);
    }
    if (this.rahatFemaleTotalSeats > oldRahatFemaleTotal) {
      this.availableRahatFemaleSeats += (this.rahatFemaleTotalSeats - oldRahatFemaleTotal);
    }
  }

  next();
});

module.exports = mongoose.model('Event', eventSchema);
