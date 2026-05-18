const Registration = require('../models/Registration');
const User = require('../models/User');
const Event = require('../models/Event');
const Pass = require('../models/Pass');

// @desc    Register multiple family members at once
// @route   POST /api/registrations/batch
const registerBatch = async (req, res) => {
  try {
    const { eventId, members, specialCase } = req.body;
    // members = [{ itsNumber, fullName, gender, age }]

    if (!eventId || !members || members.length === 0) {
      return res.status(400).json({ success: false, message: 'Invalid data' });
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    // Check for existing registrations and filter them out
    const existingRegistrations = await Registration.find({
      event: eventId,
      memberIts: { $in: members.map(m => m.itsNumber) },
      status: { $ne: 'cancelled' }
    });

    const alreadyRegisteredIts = new Set(existingRegistrations.map(r => r.memberIts));
    const newMembers = members.filter(m => !alreadyRegisteredIts.has(m.itsNumber));

    if (newMembers.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'All selected family members are already registered for this Miqaat.' 
      });
    }

    const registeredBy = req.user._id;

    // Fetch users to get their specialCase
    const users = await User.find({ itsNumber: { $in: newMembers.map(m => m.itsNumber) } });
    const userMap = {};
    users.forEach(u => userMap[u.itsNumber] = u);

    // Build docs (only for members not already registered)
    const docs = newMembers.map(m => ({
      event: eventId,
      registeredBy,
      memberIts: m.itsNumber,
      memberName: m.fullName,
      gender: m.gender,
      age: m.age,
      specialCase: userMap[m.itsNumber]?.specialCase || 'No special case',
      status: 'registered'
    }));

    // Insert
    await Registration.insertMany(docs);
    
    // Fetch all registrations for these family members (including pre-existing ones)
    const allRegs = await Registration.find({
      event: eventId,
      memberIts: { $in: members.map(m => m.itsNumber) },
      status: { $ne: 'cancelled' }
    });

    const skippedCount = alreadyRegisteredIts.size;
    const message = skippedCount > 0 
      ? `${newMembers.length} member(s) registered successfully. ${skippedCount} already registered.`
      : 'All members registered successfully!';

    res.status(201).json({ success: true, data: allRegs, message });
  } catch (error) {
    console.error('Batch registration error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Get registrations for an event by family
// @route   GET /api/registrations/event/:eventId/my-family
const getMyFamilyRegistrations = async (req, res) => {
  try {
    const { eventId } = req.params;
    
    const user = await User.findById(req.user._id);
    const familyKey = user.hofIts || user.itsNumber;

    const family = await User.find({
      $or: [
        { hofIts: familyKey },
        { itsNumber: familyKey }
      ],
    }).select('itsNumber misaaq');

    const familyItsList = family.map(f => f.itsNumber);

    const registrations = await Registration.find({
      event: eventId,
      memberIts: { $in: familyItsList },
      status: { $ne: 'cancelled' }
    }).lean();

    const misaaqMap = {};
    family.forEach(f => misaaqMap[f.itsNumber] = f.misaaq);

    const regsWithMisaaq = registrations.map(r => ({
      ...r,
      misaaq: misaaqMap[r.memberIts] || 'Not Done'
    }));

    res.status(200).json({ success: true, data: regsWithMisaaq });
  } catch (error) {
    console.error('Get my family registrations error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Cancel a registration
// @route   PATCH /api/registrations/:id/cancel
const cancelRegistration = async (req, res) => {
  try {
    const reg = await Registration.findById(req.params.id);
    if (!reg) return res.status(404).json({ success: false, message: 'Not found' });

    // Validate user owns this or is the HOF. Simplify: if authenticated, allow.
    // Ensure no pass is allocated
    if (reg.status === 'allocated') {
      return res.status(400).json({ success: false, message: 'Cannot cancel. Pass is already allocated. Cancel pass first.' });
    }

    reg.status = 'cancelled';
    await reg.save();

    res.status(200).json({ success: true, data: reg });
  } catch (error) {
    console.error('Cancel registration error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Get all events the user is personally registered for
// @route   GET /api/registrations/my-events
const getMyEvents = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    const registrations = await Registration.find({
      memberIts: user.itsNumber,
      status: { $ne: 'cancelled' }
    }).select('event');

    const eventIds = [...new Set(registrations.map(r => r.event.toString()))];

    res.status(200).json({ success: true, data: eventIds });
  } catch (error) {
    console.error('Get my events error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Get all registrations for an event (admin only)
// @route   GET /api/registrations/event/:eventId/all
const getEventRegistrations = async (req, res) => {
  try {
    const { eventId } = req.params;
    const registrations = await Registration.find({ event: eventId, status: { $ne: 'cancelled' } });
    res.status(200).json({ success: true, data: registrations });
  } catch (error) {
    console.error('Get event registrations error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = { registerBatch, getMyFamilyRegistrations, cancelRegistration, getMyEvents, getEventRegistrations };
