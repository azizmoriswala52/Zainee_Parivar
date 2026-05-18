const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });

const Event = require('./models/Event');
const { syncEventSeats } = require('./controllers/eventController');
const MaleSeat = require('./models/MaleSeat');
const FemaleSeat = require('./models/FemaleSeat');

async function run() {
  const ev = await Event.findById('69ea16b79a1cb9d79d64f36f');
  
  // Sync Male Seats
  const expectedMaleSeats = new Set();
  if (ev.maleSeating) {
    for (const row of ev.maleSeating) {
      for (let i = row.from; i <= row.to; i++) {
        expectedMaleSeats.add(`${row.prefix}-${i}`);
      }
    }
  }

  const maleSeatsToInsert = [];
  for (const seatNumber of expectedMaleSeats) {
      maleSeatsToInsert.push({ event: ev._id, seatNumber, status: 'available' });
  }
  if (maleSeatsToInsert.length > 0) {
    await MaleSeat.insertMany(maleSeatsToInsert);
  }

  // Sync Female Seats
  const expectedFemaleSeats = new Set();
  if (ev.femaleSeating) {
    for (const row of ev.femaleSeating) {
      for (let i = row.from; i <= row.to; i++) {
        expectedFemaleSeats.add(`${row.prefix}-${i}`);
      }
    }
  }

  const femaleSeatsToInsert = [];
  for (const seatNumber of expectedFemaleSeats) {
      femaleSeatsToInsert.push({ event: ev._id, seatNumber, status: 'available' });
  }
  if (femaleSeatsToInsert.length > 0) {
    await FemaleSeat.insertMany(femaleSeatsToInsert);
  }

  const mCount = await MaleSeat.countDocuments({ event: ev._id });
  const fCount = await FemaleSeat.countDocuments({ event: ev._id });
  console.log(`Synced to new architecture. Male Seats: ${mCount}, Female Seats: ${fCount}`);
  process.exit(0);
}
run();
