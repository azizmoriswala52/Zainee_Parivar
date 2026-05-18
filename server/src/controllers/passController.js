const Pass = require('../models/Pass');
const Event = require('../models/Event');

const isWindowOpen = (event) => {
  if (!event.passAllocationDateFrom) return true;
  
  const datePart = typeof event.passAllocationDateFrom === 'string'
    ? event.passAllocationDateFrom.split('T')[0]
    : event.passAllocationDateFrom.toISOString().split('T')[0];

  const [year, month, day] = datePart.split('-').map(Number);
  let hours = 0;
  let minutes = 0;

  if (event.passAllocationTimeFrom) {
    const match = event.passAllocationTimeFrom.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    if (match) {
      hours = parseInt(match[1]);
      minutes = parseInt(match[2]);
      const ampm = match[3].toUpperCase();
      if (ampm === 'PM' && hours < 12) hours += 12;
      if (ampm === 'AM' && hours === 12) hours = 0;
    }
  }

  // Create a UTC date representing the absolute target time
  const targetDate = new Date(Date.UTC(year, month - 1, day, hours, minutes, 0, 0));
  
  // Since Docker runs in UTC, adjust the current time to match the user's IST (+05:30)
  const now = new Date();
  const istNow = new Date(now.getTime() + (5 * 60 + 30) * 60000);
  
  return istNow >= targetDate;
};

// @desc    Book a pass for an event
// @route   POST /api/passes/book
const bookPass = async (req, res) => {
  try {
    const { registrationId } = req.body;

    if (!registrationId) {
      return res.status(400).json({ success: false, message: 'Registration ID is required.' });
    }

    const Registration = require('../models/Registration');
    const registration = await Registration.findById(registrationId).populate('event');

    if (!registration) {
      return res.status(404).json({ success: false, message: 'Registration not found.' });
    }

    if (registration.status === 'allocated') {
      return res.status(400).json({ success: false, message: 'Pass already allocated for this registration.' });
    }

    if (registration.status === 'cancelled') {
      return res.status(400).json({ success: false, message: 'Registration was cancelled.' });
    }

    const event = registration.event;

    if (!isWindowOpen(event)) {
      return res.status(400).json({ success: false, message: 'Pass allocation window has not started yet.' });
    }

    const isMale = registration.gender === 'Male';
    const isRahatFemale = !isMale && registration.specialCase?.includes('Rahat');

    let updateCondition = {};
    let updateInc = {};
    if (isMale) {
      updateCondition = { availableMaleSeats: { $gt: 0 } };
      updateInc = { availableMaleSeats: -1 };
    } else if (isRahatFemale) {
      updateCondition = { availableRahatFemaleSeats: { $gt: 0 } };
      updateInc = { availableRahatFemaleSeats: -1 };
    } else {
      updateCondition = { availableFemaleSeats: { $gt: 0 } };
      updateInc = { availableFemaleSeats: -1 };
    }

    // Atomic check and decrement
    const updatedEvent = await Event.findOneAndUpdate(
      {
        _id: event._id,
        ...updateCondition
      },
      { $inc: updateInc },
      { new: true }
    );

    if (!updatedEvent) {
      return res.status(400).json({ success: false, message: `No ${registration.gender}${isRahatFemale ? ' (Rahat)' : ''} seats available for this event.` });
    }

    const Seat = require('../models/Seat');
    
    let genderCategory = 'Female';
    if (isMale) genderCategory = 'Male';
    else if (isRahatFemale) genderCategory = 'RahatFemale';

    const assignedSeatDoc = await Seat.findOneAndUpdate(
      { forMiqaat: event._id, gender: genderCategory, status: 'available' },
      { $set: { status: 'allocated', itsNumber: registration.memberIts } },
      { sort: { seatNumber: 1 }, new: true, collation: { locale: 'en_US', numericOrdering: true } }
    );

    if (!assignedSeatDoc) {
      // Revert event counter
      await Event.updateOne({ _id: event._id }, { $inc: { [Object.keys(updateInc)[0]]: 1 } });
      return res.status(400).json({ success: false, message: `No seats available at this time.`, seatsFull: true });
    }

    const pass = await Pass.create({
      event: event._id,
      user: req.user._id,
      registration: registration._id,
      seatNumber: assignedSeatDoc.seatNumber,
      block: registration.specialCase?.includes('Rahat') ? 'Rahat Block' : 'General',
      venue: event.venue || '',
      age: registration.age,
      gender: registration.gender,
      passType: 'General',
      passCode: `ZP-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 8)}`.toUpperCase(),
    });

    assignedSeatDoc.pass = pass._id;
    await assignedSeatDoc.save();

    registration.status = 'allocated';
    await registration.save();

    await pass.populate('event', 'title date time venue');

    res.status(201).json({ success: true, message: 'Pass allocated successfully!', data: pass });
  } catch (error) {
    console.error('BookPass error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc    Book passes for multiple registrations (FCFS)
// @route   POST /api/passes/book-batch
const bookPassBatch = async (req, res) => {
  try {
    const { eventId, registrationIds, selectedVenue } = req.body;

    if (!eventId || !registrationIds || !Array.isArray(registrationIds) || registrationIds.length === 0) {
      return res.status(400).json({ success: false, message: 'Invalid data provided.' });
    }

    const event = await Event.findById(eventId);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });

    if (!isWindowOpen(event)) {
      return res.status(400).json({ success: false, message: 'Pass allocation window has not started yet.' });
    }

    const Registration = require('../models/Registration');
    const registrations = await Registration.find({
      _id: { $in: registrationIds },
      event: eventId,
      status: 'registered' // only process unallocated/uncancelled
    });

    if (registrations.length === 0) {
      return res.status(400).json({ success: false, message: 'No eligible registrations found to allocate.' });
    }

    // We remove the strict pre-check to allow partial allocation + waitlist overflow.
    const Seat = require('../models/Seat');
    const Waitlist = require('../models/Waitlist');

    const newPasses = [];
    const waitlistedEntries = [];
    const registrationsToAllocate = [];
    const registrationsToWaitlist = [];
    const queueTracker = {};

    // Atomic allocation loop
    for (const reg of registrations) {
      const isMale = reg.gender === 'Male';
      const isRahatFemale = !isMale && reg.specialCase?.includes('Rahat');

      let genderCategory = 'Female';
      if (isMale) genderCategory = 'Male';
      else if (isRahatFemale) genderCategory = 'RahatFemale';

      // Atomically find and claim ONE available seat using numeric sort
      let assignedSeatDoc = await Seat.findOneAndUpdate(
        { forMiqaat: eventId, gender: genderCategory, status: 'available' },
        { $set: { status: 'allocated', itsNumber: reg.memberIts } },
        { sort: { seatNumber: 1 }, new: true, collation: { locale: 'en_US', numericOrdering: true } } // Sort ensures we fill from front to back correctly
      );

      if (assignedSeatDoc) {
        // Seat found! Create pass.
        const pass = await Pass.create({
          event: event._id,
          user: req.user._id,
          registration: reg._id,
          seatNumber: assignedSeatDoc.seatNumber,
          block: reg.specialCase?.includes('Rahat') ? 'Rahat Block' : 'General',
          venue: selectedVenue || event.venue || '',
          age: reg.age,
          gender: reg.gender,
          passType: 'General',
          passCode: `ZP-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 8)}`.toUpperCase(),
        });

        // Link pass to seat
        assignedSeatDoc.pass = pass._id;
        await assignedSeatDoc.save();

        registrationsToAllocate.push(reg._id);
        newPasses.push(pass);
      } else {
        // No seat found! Auto-Waitlist
        const block = isRahatFemale ? 'Rahat Block' : 'General';
        const trackerKey = `${reg.gender}-${block}`;
        
        if (queueTracker[trackerKey] === undefined) {
          const lastEntry = await Waitlist.findOne({ event: eventId, gender: reg.gender, block }).sort('-queueNumber');
          queueTracker[trackerKey] = lastEntry ? lastEntry.queueNumber : 0;
        }
        queueTracker[trackerKey]++;
        
        const waitlistEntry = await Waitlist.create({
          event: eventId,
          user: req.user._id,
          registration: reg._id,
          gender: reg.gender,
          block,
          queueNumber: queueTracker[trackerKey],
        });
        
        registrationsToWaitlist.push(reg._id);
        waitlistedEntries.push(waitlistEntry);
      }
    }

    if (registrationsToAllocate.length > 0) {
      await Registration.updateMany(
        { _id: { $in: registrationsToAllocate } },
        { $set: { status: 'allocated' } }
      );
    }
    
    if (registrationsToWaitlist.length > 0) {
      await Registration.updateMany(
        { _id: { $in: registrationsToWaitlist } },
        { $set: { status: 'waitlisted' } }
      );
    }

    const allocatedMaleCount = newPasses.filter(p => p.gender === 'Male').length;
    const allocatedFemaleCount = newPasses.filter(p => p.gender === 'Female' && p.block !== 'Rahat Block').length;
    const allocatedRahatFemaleCount = newPasses.filter(p => p.gender === 'Female' && p.block === 'Rahat Block').length;

    // Atomic counter update for event
    await Event.updateOne(
      { _id: eventId },
      { $inc: { availableMaleSeats: -allocatedMaleCount, availableFemaleSeats: -allocatedFemaleCount, availableRahatFemaleSeats: -allocatedRahatFemaleCount } }
    );

    let finalMessage = 'Passes allocated successfully!';
    if (newPasses.length > 0 && waitlistedEntries.length > 0) {
      finalMessage = `Partially allocated! ${newPasses.length} seat(s) confirmed, and ${waitlistedEntries.length} member(s) joined the waitlist.`;
    } else if (newPasses.length === 0 && waitlistedEntries.length > 0) {
      finalMessage = `No seats available. All ${waitlistedEntries.length} selected member(s) were added to the waitlist.`;
    }

    res.status(201).json({ 
      success: true, 
      message: finalMessage, 
      data: { passes: newPasses, waitlists: waitlistedEntries } 
    });
  } catch (error) {
    console.error('BookPassBatch error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc    Join waitlist for multiple registrations
// @route   POST /api/passes/waitlist-batch
const joinWaitlistBatch = async (req, res) => {
  try {
    const { eventId, registrationIds } = req.body;

    if (!eventId || !registrationIds || !Array.isArray(registrationIds) || registrationIds.length === 0) {
      return res.status(400).json({ success: false, message: 'Invalid data provided.' });
    }

    const event = await Event.findById(eventId);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });

    if (!isWindowOpen(event)) {
      return res.status(400).json({ success: false, message: 'Pass allocation window has not started yet.' });
    }

    const Registration = require('../models/Registration');
    const Waitlist = require('../models/Waitlist');

    const registrations = await Registration.find({
      _id: { $in: registrationIds },
      event: eventId,
      status: 'registered'
    });

    if (registrations.length === 0) {
      return res.status(400).json({ success: false, message: 'No eligible registrations found to waitlist.' });
    }

    const WaitlistEntries = [];

    for (const reg of registrations) {
      const existing = await Waitlist.findOne({ event: eventId, registration: reg._id });
      if (existing) continue;

      const isMale = reg.gender === 'Male';
      const block = (!isMale && reg.specialCase?.includes('Rahat')) ? 'Rahat Block' : 'General';

      const lastEntry = await Waitlist.findOne({ event: eventId, gender: reg.gender, block }).sort('-queueNumber');
      const queueNumber = lastEntry ? lastEntry.queueNumber + 1 : 1;

      const wl = await Waitlist.create({
        event: eventId,
        user: req.user._id,
        registration: reg._id,
        gender: reg.gender,
        block,
        queueNumber
      });
      
      WaitlistEntries.push(wl);
      
      reg.status = 'waitlisted';
      await reg.save();
    }

    res.status(201).json({ success: true, message: 'Successfully joined waitlist!', data: WaitlistEntries });
  } catch (error) {
    console.error('JoinWaitlistBatch error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc    Get user's and family's passes
// @route   GET /api/passes/my
const getMyPasses = async (req, res) => {
  try {
    const User = require('../models/User');
    const Registration = require('../models/Registration');

    const user = await User.findById(req.user._id);
    const familyKey = user.hofIts || user.itsNumber;

    const family = await User.find({
      $or: [
        { hofIts: familyKey },
        { itsNumber: familyKey }
      ],
    }).select('itsNumber');

    const familyItsList = family.map(f => f.itsNumber);

    const familyRegistrations = await Registration.find({
      memberIts: { $in: familyItsList }
    }).select('_id');

    const familyRegistrationIds = familyRegistrations.map(r => r._id);

    // Only fetch passes for events that are in production status
    const productionEvents = await Event.find({ miqaatStatus: 'production' }).select('_id');
    const productionEventIds = productionEvents.map(e => e._id);

    const passes = await Pass.find({
      $or: [
        { registration: { $in: familyRegistrationIds } },
        { user: req.user._id }
      ],
      status: 'booked',
      event: { $in: productionEventIds }
    })
      .populate('event', 'title date time venue bannerImage strictDetails instructions miqaatStatus')
      .populate('registration')
      .sort({ createdAt: -1 });

    const Waitlist = require('../models/Waitlist');
    const waitlists = await Waitlist.find({
      $or: [
        { registration: { $in: familyRegistrationIds } },
        { user: req.user._id }
      ],
      event: { $in: productionEventIds }
    })
      .populate('event', 'title date time venue bannerImage strictDetails instructions miqaatStatus')
      .populate('registration')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      passesCount: passes.length,
      waitlistsCount: waitlists.length,
      data: passes,
      waitlists: waitlists,
    });
  } catch (error) {
    console.error('GetMyPasses error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc    Get all passes for an event (admin)
// @route   GET /api/passes/event/:eventId
const getEventPasses = async (req, res) => {
  try {
    const passes = await Pass.find({ event: req.params.eventId })
      .populate('user', 'itsNumber fullName phone')
      .populate('registration')
      .populate('event', 'title date')
      .collation({ locale: 'en_US', numericOrdering: true })
      .sort({ seatNumber: 1 });

    res.status(200).json({
      success: true,
      count: passes.length,
      data: passes,
    });
  } catch (error) {
    console.error('GetEventPasses error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc    Cancel a pass
// @route   PATCH /api/passes/:id/cancel
const cancelPass = async (req, res) => {
  try {
    const { reason } = req.body;
    const pass = await Pass.findById(req.params.id);

    if (!pass) {
      return res.status(404).json({ success: false, message: 'Pass not found.' });
    }

    if (!reason || reason.trim() === '') {
      return res.status(400).json({ success: false, message: 'Cancellation reason is required.' });
    }

    if (pass.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to cancel this pass.' });
    }

    if (pass.status === 'cancelled') {
      return res.status(400).json({ success: false, message: 'Pass is already cancelled.' });
    }

    pass.status = 'cancelled';
    pass.cancellationReason = reason;
    await pass.save();

    const Seat = require('../models/Seat');
    const seat = await Seat.findOne({ pass: pass._id });

    const Waitlist = require('../models/Waitlist');
    const topWaitlist = await Waitlist.findOne({
      event: pass.event,
      gender: pass.gender,
      block: pass.block,
    }).sort('queueNumber');

    const Registration = require('../models/Registration');
    const originalRegistration = await Registration.findById(pass.registration);
    if (originalRegistration) {
      originalRegistration.status = 'registered';
      await originalRegistration.save();
    }

    if (topWaitlist && seat) {
      // Auto-promote waitlisted member
      const Registration = require('../models/Registration');
      const waitlistedReg = await Registration.findById(topWaitlist.registration);
      
      const newPass = await Pass.create({
        event: pass.event,
        user: topWaitlist.user,
        registration: topWaitlist.registration,
        seatNumber: seat.seatNumber,
        block: pass.block,
        venue: pass.venue,
        age: waitlistedReg ? waitlistedReg.age : '',
        gender: pass.gender,
        passType: 'General',
        passCode: `ZP-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 8)}`.toUpperCase(),
      });

      // Assign seat to the promoted user
      seat.status = 'allocated';
      seat.itsNumber = waitlistedReg ? waitlistedReg.memberIts : null;
      seat.pass = newPass._id;
      await seat.save();

      // Update registration status
      if (waitlistedReg) {
        waitlistedReg.status = 'allocated';
        await waitlistedReg.save();
      }

      // Remove waitlist entry
      await Waitlist.findByIdAndDelete(topWaitlist._id);

    } else {
      // Free the seat
      if (seat) {
        seat.status = 'available';
        seat.pass = null;
        seat.itsNumber = null;
        await seat.save();
      }

      // Restore the event seat counter
      const event = await Event.findById(pass.event);
      if (event) {
        if (pass.gender === 'Male') {
          event.availableMaleSeats += 1;
        } else if (pass.block === 'Rahat Block') {
          event.availableRahatFemaleSeats += 1;
        } else {
          event.availableFemaleSeats += 1;
        }
        await event.save();
      }
    }

    res.status(200).json({
      success: true,
      message: 'Pass cancelled successfully.',
      data: pass,
    });
  } catch (error) {
    console.error('CancelPass error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc    Cancel a waitlist entry
// @route   DELETE /api/passes/waitlist/:id
const cancelWaitlist = async (req, res) => {
  try {
    const Waitlist = require('../models/Waitlist');
    const Registration = require('../models/Registration');
    
    let waitlist = await Waitlist.findById(req.params.id);
    if (!waitlist) {
      // Try finding by registration ID instead
      waitlist = await Waitlist.findOne({ registration: req.params.id });
    }
    
    if (!waitlist) {
      return res.status(404).json({ success: false, message: 'Waitlist entry not found.' });
    }

    if (waitlist.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to cancel this waitlist.' });
    }

    const { event, gender, block, queueNumber } = waitlist;

    // Delete waitlist entry
    await Waitlist.findByIdAndDelete(waitlist._id);

    // Revert registration status to 'registered'
    await Registration.findByIdAndUpdate(waitlist.registration, { status: 'registered' });

    // Decrement queueNumber for all subsequent waitlisted members in the same block
    await Waitlist.updateMany(
      { event, gender, block, queueNumber: { $gt: queueNumber } },
      { $inc: { queueNumber: -1 } }
    );

    res.status(200).json({ success: true, message: 'Waitlist cancelled successfully.' });
  } catch (error) {
    console.error('CancelWaitlist error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { bookPass, bookPassBatch, joinWaitlistBatch, getMyPasses, getEventPasses, cancelPass, cancelWaitlist };
