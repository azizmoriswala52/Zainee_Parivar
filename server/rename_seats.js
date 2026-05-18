const mongoose = require('mongoose');
const URI = 'mongodb://azizmoriswala94_db_user:UFz2geJ5DjI55OaI@ac-r0iww68-shard-00-00.ypob1ca.mongodb.net:27017,ac-r0iww68-shard-00-01.ypob1ca.mongodb.net:27017,ac-r0iww68-shard-00-02.ypob1ca.mongodb.net:27017/zainee_parivar?ssl=true&replicaSet=atlas-kxce1m-shard-0&authSource=admin&retryWrites=true&w=majority';

mongoose.connect(URI).then(async () => {
  const db = mongoose.connection.db;
  
  // drop all indexes except _id
  try {
    const indexes = await db.collection('seats').indexes();
    for (const index of indexes) {
      if (index.name !== '_id_') {
        console.log('Dropping index:', index.name);
        await db.collection('seats').dropIndex(index.name);
      }
    }
  } catch (err) {
    console.log('Error dropping indexes:', err.message);
  }

  const result = await db.collection('seats').updateMany(
    { event: { $exists: true } },
    { $rename: { 'event': 'forMiqaat' } }
  );
  console.log('Renamed event to forMiqaat in seats:', result.modifiedCount);
  
  // Re-sync indexes using the new Seat model
  const Seat = require('./src/models/Seat');
  await Seat.syncIndexes();
  console.log('Indexes synced');
  
  process.exit(0);
});
