const mongoose = require('mongoose');
const URI = 'mongodb://azizmoriswala94_db_user:UFz2geJ5DjI55OaI@ac-r0iww68-shard-00-00.ypob1ca.mongodb.net:27017,ac-r0iww68-shard-00-01.ypob1ca.mongodb.net:27017,ac-r0iww68-shard-00-02.ypob1ca.mongodb.net:27017/zainee_parivar?ssl=true&replicaSet=atlas-kxce1m-shard-0&authSource=admin&retryWrites=true&w=majority';

mongoose.connect(URI).then(async () => {
  const Event = require('./src/models/Event');
  const Seat = require('./src/models/Seat');
  const Registration = require('./src/models/Registration');
  
  const event = await Event.findOne({});
  const reg = await Registration.findOne({ memberName: 'Aziz Shabbir Moriswala' });
  
  const eventId = event._id;
  const genderCategory = reg.gender;
  
  console.log('Trying to find seat for:', eventId, genderCategory);
  
  let assignedSeatDoc = await Seat.findOneAndUpdate(
    { forMiqaat: eventId, gender: genderCategory, status: 'available' },
    { $set: { status: 'allocated', itsNumber: reg.memberIts } },
    { sort: { seatNumber: 1 }, new: true, collation: { locale: 'en_US', numericOrdering: true } }
  );
  
  console.log('Result:', assignedSeatDoc);
  process.exit(0);
});
