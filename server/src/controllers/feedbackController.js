const Feedback = require('../models/Feedback');

// @desc    Submit feedback
// @route   POST /api/feedback
const submitFeedback = async (req, res) => {
  try {
    const { feedbackType, message } = req.body;

    if (!feedbackType || !message) {
      return res.status(400).json({
        success: false,
        message: 'Feedback type and message are required',
      });
    }

    const feedback = await Feedback.create({
      user: req.user._id,
      feedbackType,
      message,
    });

    res.status(201).json({
      success: true,
      data: feedback,
    });
  } catch (error) {
    console.error('Submit feedback error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Get all feedback (admin only)
// @route   GET /api/feedback/admin
const getAllFeedback = async (req, res) => {
  try {
    const feedback = await Feedback.find()
      .populate('user', 'fullName itsNumber')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: feedback.length,
      data: feedback,
    });
  } catch (error) {
    console.error('Get all feedback error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = {
  submitFeedback,
  getAllFeedback,
};
