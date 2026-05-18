const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });

const Pass = require('./models/Pass');
const Seat = require('./models/Seat');

async function run() {
  const passes = await Pass.find({}).sort({ createdAt: -1 });
  const regMap = new Map();
  const duplicateIds = [];
  
  for (const pass of passes) {
    const regId = pass.registration.toString();
    if (regMap.has(regId)) {
      duplicateIds.push(pass._id);
      
      // Also mark the seat as available
      await Seat.updateOne({ event: pass.event, seatNumber: pass.seatNumber }, { status: 'available' });
    } else {
      regMap.set(regId, true);
    }
  }

  if (duplicateIds.length > 0) {
    await Pass.deleteMany({ _id: { $in: duplicateIds } });
    console.log(`Deleted ${duplicateIds.length} duplicate passes.`);
  } else {
    console.log('No duplicate passes found.');
  }

  process.exit(0);
}
run();
