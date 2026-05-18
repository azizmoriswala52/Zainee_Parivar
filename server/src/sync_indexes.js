const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });

const Seat = require('./models/Seat');

async function run() {
  try {
    // Drop the old index
    await Seat.collection.dropIndex('event_1_seatNumber_1');
    console.log('Old index dropped successfully.');
  } catch (err) {
    console.log('Old index might not exist or already dropped.', err.message);
  }

  try {
    // Build the new index
    await Seat.init(); 
    console.log('New compound index with gender synced successfully.');
  } catch (err) {
    console.error('Error building new index:', err);
  }
  
  process.exit(0);
}

run();
