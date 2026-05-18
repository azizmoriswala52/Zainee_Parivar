const mongoose = require('mongoose');
require('dotenv').config({ path: '../.env' }); // Adjust if run from root

const Event = require('./models/Event');
const Pass = require('./models/Pass');
const Registration = require('./models/Registration');
const MaleSeat = require('./models/MaleSeat');
const FemaleSeat = require('./models/FemaleSeat');
const RahatFemaleSeat = require('./models/RahatFemaleSeat');

const cleanupOrphans = async () => {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/zaineeparivar', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('Connected.');

    // Find all event IDs currently in the database
    const events = await Event.find({}, '_id');
    const validEventIds = events.map(e => e._id.toString());
    console.log(`Found ${validEventIds.length} valid events.`);

    // 1. Cleanup Passes
    const allPasses = await Pass.find({});
    const orphanedPasses = allPasses.filter(p => !validEventIds.includes(p.event?.toString()));
    if (orphanedPasses.length > 0) {
      console.log(`Deleting ${orphanedPasses.length} orphaned passes...`);
      await Pass.deleteMany({ _id: { $in: orphanedPasses.map(p => p._id) } });
    }

    // 2. Cleanup Registrations
    const allRegs = await Registration.find({});
    const orphanedRegs = allRegs.filter(r => !validEventIds.includes(r.event?.toString()));
    if (orphanedRegs.length > 0) {
      console.log(`Deleting ${orphanedRegs.length} orphaned registrations...`);
      await Registration.deleteMany({ _id: { $in: orphanedRegs.map(r => r._id) } });
    }

    // 3. Cleanup Seats
    const allMaleSeats = await MaleSeat.find({});
    const orphanedMaleSeats = allMaleSeats.filter(s => !validEventIds.includes(s.event?.toString()));
    if (orphanedMaleSeats.length > 0) {
      console.log(`Deleting ${orphanedMaleSeats.length} orphaned Male Seats...`);
      await MaleSeat.deleteMany({ _id: { $in: orphanedMaleSeats.map(s => s._id) } });
    }

    const allFemaleSeats = await FemaleSeat.find({});
    const orphanedFemaleSeats = allFemaleSeats.filter(s => !validEventIds.includes(s.event?.toString()));
    if (orphanedFemaleSeats.length > 0) {
      console.log(`Deleting ${orphanedFemaleSeats.length} orphaned Female Seats...`);
      await FemaleSeat.deleteMany({ _id: { $in: orphanedFemaleSeats.map(s => s._id) } });
    }

    const allRahatSeats = await RahatFemaleSeat.find({});
    const orphanedRahatSeats = allRahatSeats.filter(s => !validEventIds.includes(s.event?.toString()));
    if (orphanedRahatSeats.length > 0) {
      console.log(`Deleting ${orphanedRahatSeats.length} orphaned Rahat Female Seats...`);
      await RahatFemaleSeat.deleteMany({ _id: { $in: orphanedRahatSeats.map(s => s._id) } });
    }

    console.log('Cleanup complete!');
    process.exit(0);
  } catch (error) {
    console.error('Error during cleanup:', error);
    process.exit(1);
  }
};

cleanupOrphans();
