const mongoose = require('mongoose');
const dns = require('dns');

// Force IPv4 first to prevent Docker from using IPv6 NAT64 addresses that fail
dns.setDefaultResultOrder('ipv4first');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      family: 4, // Force IPv4 to prevent ENETUNREACH on IPv6 networks
    });
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
