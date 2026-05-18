const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const User = require('./models/User');

// Load env vars
dotenv.config();

// Connect to database
connectDB();

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ limit: '1mb', extended: true }));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/events', require('./routes/events'));
app.use('/api/passes', require('./routes/passes'));
app.use('/api/registrations', require('./routes/registrations'));
app.use('/api/feedback', require('./routes/feedback'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Zainee Parivar API is running' });
});

const path = require('path');
const fs = require('fs');

// Because server.js is in /app/src, and we mounted to /app/client/dist in docker
const distPath = path.join(__dirname, '../client/dist');

// Welcome / Root route fallback (if dist is not built yet)
app.get('/', (req, res, next) => {
  if (fs.existsSync(distPath)) {
    return next();
  }
  res.json({ success: true, message: 'Welcome to Zainee Parivar API! The server is running. Run npx expo export in the client directory to serve your Web UI here.' });
});

// Statically serve the web build
app.use(express.static(distPath));
app.get('*', (req, res, next) => {
  // Let API routes fall through
  if (req.path.startsWith('/api')) {
    return next();
  }
  if (fs.existsSync(path.join(distPath, 'index.html'))) {
    res.sendFile(path.join(distPath, 'index.html'));
  } else {
    res.json({ success: true, message: 'Web UI not found. Please run npx expo export in the client folder.' });
  }
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    message: 'Internal server error.',
  });
});

// Seed admin account
const seedAdmin = async () => {
  try {
    const adminIts = process.env.ADMIN_ITS || '12345678';
    const existingAdmin = await User.findOne({ itsNumber: adminIts });

    if (!existingAdmin) {
      await User.create({
        itsNumber: adminIts,
        fullName: process.env.ADMIN_NAME || 'Admin',
        phone: process.env.ADMIN_PHONE || '0000000000',
        jamaat: 'Baroda (Surat Jamiat)',
        mohalla: 'Zainee Mohalla',
        password: process.env.ADMIN_PASSWORD || 'admin123',
        role: 'admin',
        verificationStatus: 'verified',
      });
      console.log(`✅ Admin account seeded (ITS: ${adminIts})`);
    }
  } catch (error) {
    console.error('Admin seed error:', error.message);
  }
};

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  seedAdmin();
});
