const User = require('../models/User');
const { generateToken } = require('../utils/generateToken');

// @desc    Register a new user
// @route   POST /api/auth/register
const register = async (req, res) => {
  try {
    const { itsNumber, fullName, phone, jamaat, mohalla, password, specialCase, age, gender, hofIts, relationWithHof, misaaq } = req.body;

    // Validate ITS Number format
    if (!itsNumber || !/^\d{8}$/.test(itsNumber)) {
      return res.status(400).json({
        success: false,
        message: 'ITS Number must be exactly 8 digits.',
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ itsNumber });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'An account with this ITS Number already exists.',
      });
    }

    if (hofIts && !/^\d{8}$/.test(hofIts)) {
      return res.status(400).json({
        success: false,
        message: 'HOF ITS Number must be exactly 8 digits.',
      });
    }

    // Validate required fields
    if (!fullName || !phone || !jamaat || !mohalla || !password) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters.',
      });
    }

    // Create user with pending verification
    const user = await User.create({
      itsNumber,
      fullName,
      phone,
      jamaat,
      mohalla,
      password,
      age: age ? parseInt(age) : 18,
      gender: gender || 'Male',
      hofIts: hofIts || undefined,
      relationWithHof: relationWithHof || '',
      misaaq: misaaq || 'Not Done',
      specialCase: specialCase || 'No special case',
      verificationStatus: 'pending',
    });

    // Generate token so user can login immediately (but with limited access)
    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: 'Registration successful! Your account is pending verification.',
      data: {
        token,
        user: {
          _id: user._id,
          itsNumber: user.itsNumber,
          fullName: user.fullName,
          phone: user.phone,
          jamaat: user.jamaat,
          mohalla: user.mohalla,
          role: user.role,
          verificationStatus: user.verificationStatus,
          gender: user.gender,
          age: user.age,
          misaaq: user.misaaq,
          specialCase: user.specialCase,
          hofIts: user.hofIts,
          relationWithHof: user.relationWithHof,
          dob: user.dob,
          profilePic: user.profilePic,
          createdAt: user.createdAt,
        },
      },
    });
  } catch (error) {
    console.error('Register error:', error);
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'An account with this ITS Number already exists.',
      });
    }
    res.status(500).json({
      success: false,
      message: 'Server error. Please try again.',
    });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
const login = async (req, res) => {
  try {
    const { itsNumber, password } = req.body;

    if (!itsNumber || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide ITS Number and password.',
      });
    }

    // Find user and include password field
    const user = await User.findOne({ itsNumber }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid ITS Number or password.',
      });
    }

    // Check password
    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid ITS Number or password.',
      });
    }

    // Generate 24-hour token
    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      message: 'Login successful!',
      data: {
        token,
        user: {
          _id: user._id,
          itsNumber: user.itsNumber,
          fullName: user.fullName,
          phone: user.phone,
          jamaat: user.jamaat,
          mohalla: user.mohalla,
          role: user.role,
          verificationStatus: user.verificationStatus,
          gender: user.gender,
          age: user.age,
          misaaq: user.misaaq,
          specialCase: user.specialCase,
          hofIts: user.hofIts,
          relationWithHof: user.relationWithHof,
          dob: user.dob,
          profilePic: user.profilePic,
          createdAt: user.createdAt,
        },
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error. Please try again.',
    });
  }
};

// @desc    Get current logged in user
// @route   GET /api/auth/me
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    console.error('GetMe error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error.',
    });
  }
};

module.exports = { register, login, getMe };
