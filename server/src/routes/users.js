const express = require('express');
const { protect, adminOnly } = require('../middleware/auth');
const { getFamilyMembers, getAllUsers, getUserStats, updateVerificationStatus, updateProfile, deleteUser, adminUpdateUser, uploadProfilePicBase64, getMediaUrl } = require('../controllers/userController');

const router = express.Router();

// User routes (Static paths MUST go before parametric paths)
router.post('/profile-pic', protect, uploadProfilePicBase64);
router.get('/media/*', getMediaUrl);
router.get('/family', protect, getFamilyMembers);
router.patch('/profile', protect, updateProfile);

// Admin / Parametric routes
router.get('/', protect, adminOnly, getAllUsers);
router.get('/stats', protect, adminOnly, getUserStats);
router.patch('/:id/verify', protect, adminOnly, updateVerificationStatus);
router.patch('/:id', protect, adminOnly, adminUpdateUser);
router.delete('/:id', protect, adminOnly, deleteUser);

module.exports = router;
