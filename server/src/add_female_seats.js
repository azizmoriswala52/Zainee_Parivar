const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });

const Event = require('./models/Event');
const Seat = require('./models/Seat');

async function run() {
  const ev = await Event.findById('69ea16b79a1cb9d79d64f36f');
  
  // Set female seating to B-1 to B-10
  ev.femaleSeating = [
    {
      prefix: 'B',
      from: 1,
      to: 10
    }
  ];
  await ev.save();

  // Generate seats
  const expectedSeats = new Map();
  for (const row of ev.femaleSeating) {
    for (let i = row.from; i <= row.to; i++) {
      expectedSeats.set(`${row.prefix}-${i}`, 'Female');
    }
  }

  const existingSeats = await Seat.find({ event: ev._id, gender: 'Female' });
  const existingMap = new Map();
  for (const seat of existingSeats) {
    existingMap.set(seat.seatNumber, seat);
  }

  const seatsToInsert = [];
  for (const [seatNumber, gender] of expectedSeats.entries()) {
    if (!existingMap.has(seatNumber)) {
      seatsToInsert.push({
        event: ev._id,
        seatNumber,
        gender,
        status: 'available'
      });
    }
  }

  if (seatsToInsert.length > 0) {
    await Seat.insertMany(seatsToInsert);
  }

  const seatsCount = await Seat.countDocuments({ event: ev._id, gender: 'Female' });
  console.log(`Synced female seats. Event now has ${seatsCount} Female seats.`);
  process.exit(0);
}
run();
