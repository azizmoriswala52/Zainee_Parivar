const mongoose = require('mongoose');
const URI = 'mongodb://azizmoriswala94_db_user:UFz2geJ5DjI55OaI@ac-r0iww68-shard-00-00.ypob1ca.mongodb.net:27017,ac-r0iww68-shard-00-01.ypob1ca.mongodb.net:27017,ac-r0iww68-shard-00-02.ypob1ca.mongodb.net:27017/zainee_parivar?ssl=true&replicaSet=atlas-kxce1m-shard-0&authSource=admin&retryWrites=true&w=majority';

mongoose.connect(URI).then(async () => {
  const Event = require('./src/models/Event');
  const Seat = require('./src/models/Seat');
  
  const events = await Event.find({});
  for (let event of events) {
    const availMale = await Seat.countDocuments({ forMiqaat: event._id, gender: 'Male', status: 'available' });
    const availFemale = await Seat.countDocuments({ forMiqaat: event._id, gender: 'Female', status: 'available' });
    const availRahat = await Seat.countDocuments({ forMiqaat: event._id, gender: 'RahatFemale', status: 'available' });
    
    console.log('Fixing Event:', event.title);
    console.log('Male:', event.availableMaleSeats, '->', availMale);
    console.log('Female:', event.availableFemaleSeats, '->', availFemale);
    
    await Event.updateOne({ _id: event._id }, {
      $set: {
        availableMaleSeats: availMale,
        availableFemaleSeats: availFemale,
        availableRahatFemaleSeats: availRahat
      }
    });
  }
  
  console.log('Fixed Event Counters!');
  process.exit(0);
});
