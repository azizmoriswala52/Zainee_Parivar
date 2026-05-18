const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });

const Event = require('./models/Event');
const Seat = require('./models/Seat');

const syncEventSeats = async (event) => {
  const expectedSeats = new Map();
  
  if (event.maleSeating) {
    for (const row of event.maleSeating) {
      for (let i = row.from; i <= row.to; i++) {
        expectedSeats.set(`${row.prefix}-${i}`, 'Male');
      }
    }
  }
  
  if (event.femaleSeating) {
    for (const row of event.femaleSeating) {
      for (let i = row.from; i <= row.to; i++) {
        expectedSeats.set(`${row.prefix}-${i}`, 'Female');
      }
    }
  }

  const existingSeats = await Seat.find({ event: event._id });
  const existingMap = new Map();
  for (const seat of existingSeats) {
    existingMap.set(seat.seatNumber, seat);
  }

  const seatsToInsert = [];
  for (const [seatNumber, gender] of expectedSeats.entries()) {
    if (!existingMap.has(seatNumber)) {
      seatsToInsert.push({
        event: event._id,
        seatNumber,
        gender,
        status: 'available'
      });
    } else {
      const seat = existingMap.get(seatNumber);
      if (seat.gender !== gender) {
        await Seat.updateOne({ _id: seat._id }, { gender });
      }
    }
  }

  if (seatsToInsert.length > 0) {
    await Seat.insertMany(seatsToInsert);
  }

  const seatsToDelete = [];
  for (const seat of existingSeats) {
    if (!expectedSeats.has(seat.seatNumber) && seat.status === 'available') {
      seatsToDelete.push(seat._id);
    }
  }

  if (seatsToDelete.length > 0) {
    await Seat.deleteMany({ _id: { $in: seatsToDelete } });
  }
};

async function run() {
  const ev = await Event.findById('69ea16b79a1cb9d79d64f36f');
  await syncEventSeats(ev);
  const seatsCount = await Seat.countDocuments({ event: ev._id });
  console.log(`Synced seats. Event now has ${seatsCount} seats.`);
  process.exit(0);
}
run();
