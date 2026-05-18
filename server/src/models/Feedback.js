const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User is required'],
  },
  feedbackType: {
    type: String,
    enum: ['suggestion', 'bug', 'compliment', 'other'],
    required: [true, 'Feedback type is required'],
  },
  message: {
    type: String,
    required: [true, 'Message cannot be empty'],
    trim: true,
  },
  status: {
    type: String,
    enum: ['New', 'In Progress', 'Resolved'],
    default: 'New',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Feedback', feedbackSchema);
