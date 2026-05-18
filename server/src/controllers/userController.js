const User = require('../models/User');

// @desc    Get all users (admin)
// @route   GET /api/users
const getAllUsers = async (req, res) => {
  try {
    const { status } = req.query;
    let filter = {};

    if (status && ['pending', 'verified', 'rejected'].includes(status)) {
      filter.verificationStatus = status;
    }

    // Exclude admin accounts from listing
    filter.role = { $ne: 'admin' };

    const users = await User.find(filter).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    console.error('GetAllUsers error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error.',
    });
  }
};

// @desc    Update user verification status (admin)
// @route   PATCH /api/users/:id/verify
const updateVerificationStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!status || !['verified', 'rejected', 'pending'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be: verified, rejected, or pending.',
      });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    if (user.role === 'admin') {
      return res.status(400).json({
        success: false,
        message: 'Cannot modify admin verification status.',
      });
    }

    user.verificationStatus = status;
    await user.save();

    res.status(200).json({
      success: true,
      message: `User ${status} successfully.`,
      data: user,
    });
  } catch (error) {
    console.error('UpdateVerification error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error.',
    });
  }
};

// @desc    Get user stats (admin dashboard)
// @route   GET /api/users/stats
const getUserStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({ role: 'user' });
    const pendingUsers = await User.countDocuments({ role: 'user', verificationStatus: 'pending' });
    const verifiedUsers = await User.countDocuments({ role: 'user', verificationStatus: 'verified' });
    const rejectedUsers = await User.countDocuments({ role: 'user', verificationStatus: 'rejected' });

    res.status(200).json({
      success: true,
      data: {
        totalUsers,
        pendingUsers,
        verifiedUsers,
        rejectedUsers,
      },
    });
  } catch (error) {
    console.error('GetUserStats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error.',
    });
  }
};

const getFamilyMembers = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    // The family key is the HOF's ITS number.
    // If the user has a hofIts set, use it. Otherwise the user IS the HOF, so use their own itsNumber.
    const familyKey = user.hofIts || user.itsNumber;

    // Find all users who belong to this family:
    // 1. Users whose hofIts matches the familyKey (family members under this HOF)
    // 2. The HOF user themselves (itsNumber === familyKey, in case their hofIts is empty)
    const family = await User.find({
      $or: [
        { hofIts: familyKey },
        { itsNumber: familyKey }
      ],
    }).select('itsNumber fullName gender age verificationStatus');

    res.status(200).json({
      success: true,
      data: family,
    });
  } catch (error) {
    console.error('getFamilyMembers error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error.',
    });
  }
};

// @desc    Update user profile
// @route   PATCH /api/users/profile
const updateProfile = async (req, res) => {
  try {
    const { fullName, phone, hofIts, relationWithHof, jamaat, mohalla, gender, age, dob, misaaq, specialCase, profilePic } = req.body;

    if (hofIts && !/^\d{8}$/.test(hofIts)) {
      return res.status(400).json({
        success: false,
        message: 'HOF ITS Number must be exactly 8 digits.',
      });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (fullName !== undefined) user.fullName = fullName;
    if (phone !== undefined) user.phone = phone;
    if (hofIts !== undefined) user.hofIts = hofIts;
    if (relationWithHof !== undefined) user.relationWithHof = relationWithHof;
    if (jamaat !== undefined) user.jamaat = jamaat;
    if (mohalla !== undefined) user.mohalla = mohalla;
    if (gender !== undefined) user.gender = gender;
    if (age !== undefined) user.age = age === '' ? null : (parseInt(age) || null);
    if (dob !== undefined) user.dob = dob;
    if (misaaq !== undefined) user.misaaq = misaaq;
    if (specialCase !== undefined) user.specialCase = specialCase;
    if (profilePic !== undefined) user.profilePic = profilePic;

    await user.save();

    res.status(200).json({
      success: true,
      data: user,
      message: 'Profile updated successfully'
    });
  } catch (error) {
    console.error('updateProfile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error.',
    });
  }
};

// @desc    Admin update user
// @route   PATCH /api/users/:id
const adminUpdateUser = async (req, res) => {
  try {
    const userToUpdate = await User.findById(req.params.id);
    if (!userToUpdate) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (userToUpdate.role === 'admin') {
      return res.status(400).json({ success: false, message: 'Cannot modify admin details.' });
    }

    const { fullName, phone, jamaat, mohalla, hofIts, relationWithHof, gender, age, dob, misaaq, specialCase, profilePic } = req.body;

    if (fullName !== undefined) userToUpdate.fullName = fullName;
    if (phone !== undefined) userToUpdate.phone = phone;
    if (jamaat !== undefined) userToUpdate.jamaat = jamaat;
    if (mohalla !== undefined) userToUpdate.mohalla = mohalla;
    if (hofIts !== undefined) userToUpdate.hofIts = hofIts;
    if (relationWithHof !== undefined) userToUpdate.relationWithHof = relationWithHof;
    if (gender !== undefined) userToUpdate.gender = gender;
    if (age !== undefined) userToUpdate.age = age === '' ? null : (parseInt(age) || null);
    if (dob !== undefined) userToUpdate.dob = dob;
    if (misaaq !== undefined) userToUpdate.misaaq = misaaq;
    if (specialCase !== undefined) userToUpdate.specialCase = specialCase;
    if (profilePic !== undefined) userToUpdate.profilePic = profilePic;

    await userToUpdate.save();
    res.status(200).json({ success: true, data: userToUpdate, message: 'User updated successfully' });
  } catch (error) {
    console.error('adminUpdateUser error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc    Delete user (admin only)
// @route   DELETE /api/users/:id
const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.role === 'admin') {
      return res.status(400).json({ success: false, message: 'Cannot delete admin account.' });
    }

    await User.deleteOne({ _id: req.params.id });

    res.status(200).json({ success: true, message: 'User deleted successfully' });
  } catch (error) {
    console.error('deleteUser error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc    Upload profile picture via base64
// @route   POST /api/users/profile-pic
const uploadProfilePicBase64 = async (req, res) => {
  try {
    const { uploadBuffer } = require('../utils/s3');
    const { base64Image } = req.body;

    if (!base64Image) {
      return res.status(400).json({ success: false, message: 'No image provided' });
    }

    // Remove header if present (e.g., data:image/jpeg;base64,...)
    const base64Data = base64Image.replace(/^data:image\/\w+;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');

    const fileName = `profile-pics/${req.user.itsNumber}.jpg`;

    await uploadBuffer(fileName, buffer, 'image/jpeg');

    const user = await User.findById(req.user._id);
    user.profilePic = fileName;
    await user.save();

    res.status(200).json({ success: true, fileName, message: 'Profile picture uploaded successfully' });
  } catch (error) {
    console.error('uploadProfilePicBase64 error:', error);
    res.status(500).json({ success: false, message: 'Server error uploading profile picture.' });
  }
};

// @desc    Get S3 view URL for media
// @route   GET /api/users/media/*
const getMediaUrl = async (req, res) => {
  try {
    const { pipeViewStream } = require('../utils/s3');
    const key = req.params[0];
    if (!key) return res.status(400).json({ success: false, message: 'No key provided.' });

    await pipeViewStream(key, res);
  } catch (error) {
    console.error('getMediaUrl error:', error);
    res.status(500).json({ success: false, message: 'Server error generating view URL.' });
  }
};

module.exports = { getAllUsers, updateVerificationStatus, getUserStats, getFamilyMembers, updateProfile, deleteUser, adminUpdateUser, uploadProfilePicBase64, getMediaUrl };
