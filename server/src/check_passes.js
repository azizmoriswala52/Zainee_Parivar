const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });

const Pass = require('./models/Pass');
const Registration = require('./models/Registration');
const User = require('./models/User');

async function check() {
  const passes = await Pass.find({ status: 'booked' }).populate('registration');
  console.log(JSON.stringify(passes, null, 2));
  process.exit(0);
}
check();
