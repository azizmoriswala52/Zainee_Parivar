const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  itsNumber: {
    type: String,
    required: [true, 'ITS Number is required'],
    unique: true,
    validate: {
      validator: function (v) {
        return /^\d{8}$/.test(v);
      },
      message: 'ITS Number must be exactly 8 digits',
    },
  },
  fullName: {
    type: String,
    required: [true, 'Full Name is required'],
    trim: true,
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    trim: true,
  },
  hofIts: {
    type: String,
    validate: {
      validator: function (v) {
        return !v || /^\d{8}$/.test(v);
      },
      message: 'HOF ITS Number must be exactly 8 digits',
    },
  },
  relationWithHof: {
    type: String,
    enum: ['Self', 'Grand Father', 'Grand Mother', 'Father', 'Mother', 'Husband', 'Brother', 'Sister', ''],
    default: '',
  },
  gender: {
    type: String,
    enum: ['Male', 'Female'],
    default: 'Male',
  },
  age: {
    type: Number,
    default: 18,
  },
  dob: {
    type: String,
    default: '',
  },
  profilePic: {
    type: String,
    default: '',
  },
  misaaq: {
    type: String,
    enum: ['Done', 'Not Done'],
    default: 'Not Done',
  },
  specialCase: {
    type: String,
    enum: ['No special case', 'Rahat block (chair have to be arrange by your own)'],
    default: 'No special case',
  },
  jamaat: {
    type: String,
    required: [true, 'Jamaat is required'],
    enum: {
      values: ['Baroda (Surat Jamiat)'],
      message: 'Invalid Jamaat selection',
    },
  },
  mohalla: {
    type: String,
    required: [true, 'Mohalla is required'],
    enum: {
      values: ['Zainee Mohalla'],
      message: 'Invalid Mohalla selection',
    },
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false,
  },
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user',
  },
  verificationStatus: {
    type: String,
    enum: ['pending', 'verified', 'rejected'],
    default: 'pending',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare entered password with hashed password
userSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
