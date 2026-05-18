const Event = require('../models/Event');
const Pass = require('../models/Pass');
const Registration = require('../models/Registration');
const Seat = require('../models/Seat');
const Waitlist = require('../models/Waitlist');

const syncEventSeats = async (event) => {
  // Common function to sync seats for a specific gender
  const syncSection = async (seatingConfig, gender) => {
    const expectedSeats = new Set();
    if (seatingConfig) {
      for (const row of seatingConfig) {
        for (let i = row.from; i <= row.to; i++) {
          expectedSeats.add(`${row.prefix}-${i}`);
        }
      }
    }

    const existingSeats = await Seat.find({ forMiqaat: event._id, gender });
    const existingMap = new Map();
    for (const seat of existingSeats) {
      existingMap.set(seat.seatNumber, seat);
    }

    const seatsToInsert = [];
    for (const seatNumber of expectedSeats) {
      if (!existingMap.has(seatNumber)) {
        seatsToInsert.push({ forMiqaat: event._id, seatNumber, gender, status: 'available' });
      }
    }
    if (seatsToInsert.length > 0) {
      await Seat.insertMany(seatsToInsert);
    }

    const seatsToDelete = [];
    for (const seat of existingSeats) {
      if (!expectedSeats.has(seat.seatNumber) && seat.status === 'available') {
        seatsToDelete.push(seat._id);
      }
    }
    if (seatsToDelete.length > 0) {
      await Seat.deleteMany({ _id: { $in: seatsToDelete } });
    }
  };

  await Promise.all([
    syncSection(event.maleSeating, 'Male'),
    syncSection(event.femaleSeating, 'Female'),
    syncSection(event.rahatFemaleSeating, 'RahatFemale'),
  ]);
};


// @desc    Get events visible to user (production only) OR all for admin
// @route   GET /api/events
const getEvents = async (req, res) => {
  try {
    const filter = { isActive: true };

    // Regular users only see production miqaats
    if (req.user.role !== 'admin') {
      filter.miqaatStatus = 'production';
    }

    const events = await Event.find(filter)
      .sort({ dateFrom: 1 })
      .populate('createdBy', 'fullName');

    res.status(200).json({
      success: true,
      count: events.length,
      data: events,
    });
  } catch (error) {
    console.error('GetEvents error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc    Get ALL events for admin (staging + production)
// @route   GET /api/events/admin/all
const getAllEventsAdmin = async (req, res) => {
  try {
    const events = await Event.find({})
      .sort({ createdAt: -1 })
      .populate('createdBy', 'fullName');

    res.status(200).json({
      success: true,
      count: events.length,
      data: events,
    });
  } catch (error) {
    console.error('GetAllEventsAdmin error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc    Get single event
// @route   GET /api/events/:id
const getEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id).populate('createdBy', 'fullName');

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Miqaat not found.',
      });
    }

    res.status(200).json({
      success: true,
      data: event,
    });
  } catch (error) {
    console.error('GetEvent error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc    Create miqaat (admin only)
// @route   POST /api/events
const createEvent = async (req, res) => {
  try {
    const {
      title, description, instructions, strictDetails,
      dateFrom, dateEnd, timeFrom, timeEnd,
      venue,
      maleSeating, femaleSeating, rahatFemaleSeating,
      passAllocationDateFrom, passAllocationDateEnd,
      passAllocationTimeFrom, passAllocationTimeEnd,
      miqaatStatus, bannerImage,
    } = req.body;

    if (!title || !dateFrom || !dateEnd) {
      return res.status(400).json({
        success: false,
        message: 'Title, start date, and end date are required.',
      });
    }

    const event = await Event.create({
      title,
      description,
      instructions,
      strictDetails,
      dateFrom: new Date(dateFrom),
      dateEnd: new Date(dateEnd),
      timeFrom,
      timeEnd,
      venue,
      maleSeating: maleSeating || [],
      femaleSeating: femaleSeating || [],
      rahatFemaleSeating: rahatFemaleSeating || [],
      passAllocationDateFrom: passAllocationDateFrom ? new Date(passAllocationDateFrom) : undefined,
      passAllocationDateEnd: passAllocationDateEnd ? new Date(passAllocationDateEnd) : undefined,
      passAllocationTimeFrom,
      passAllocationTimeEnd,
      miqaatStatus: miqaatStatus || 'staging',
      bannerImage,
      createdBy: req.user._id,
    });

    await syncEventSeats(event);

    res.status(201).json({
      success: true,
      message: 'Miqaat created successfully.',
      data: event,
    });
  } catch (error) {
    console.error('CreateEvent error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc    Update miqaat (admin only)
// @route   PATCH /api/events/:id
const updateEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Miqaat not found.',
      });
    }

    // Fields that must be converted to Date objects
    const dateFields = ['dateFrom', 'dateEnd', 'passAllocationDateFrom', 'passAllocationDateEnd'];

    // Required date fields that should never be set to empty/null
    const requiredDateFields = ['dateFrom', 'dateEnd'];

    const allowedFields = [
      'title', 'description', 'instructions', 'strictDetails',
      'dateFrom', 'dateEnd', 'timeFrom', 'timeEnd',
      'venue',
      'maleSeating', 'femaleSeating', 'rahatFemaleSeating',
      'passAllocationDateFrom', 'passAllocationDateEnd',
      'passAllocationTimeFrom', 'passAllocationTimeEnd',
      'miqaatStatus', 'isActive', 'bannerImage',
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        const value = req.body[field];

        // Skip empty/null values for required date fields to preserve existing data
        if (requiredDateFields.includes(field) && !value) {
          return;
        }

        // Convert date strings to Date objects
        if (dateFields.includes(field) && value) {
          event[field] = new Date(value);
        } else {
          event[field] = value;
        }
      }
    });

    // Handle legacy events that were created with older schema ('date' instead of 'dateFrom'/'dateEnd')
    if (!event.dateFrom) event.dateFrom = event.get('date') || new Date();
    if (!event.dateEnd) event.dateEnd = event.get('date') || new Date();

    await event.save(); // triggers pre-save to recalculate seats
    
    await syncEventSeats(event);

    res.status(200).json({
      success: true,
      message: 'Miqaat updated successfully.',
      data: event,
    });
  } catch (error) {
    console.error('UpdateEvent error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc    Delete miqaat (admin only) — cascades to passes & registrations
// @route   DELETE /api/events/:id
const deleteEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Miqaat not found.',
      });
    }

    // Cascade delete: remove all passes, registrations, seats, and waitlists for this event
    const [passResult, regResult, seatResult, waitlistResult] = await Promise.all([
      Pass.deleteMany({ event: event._id }),
      Registration.deleteMany({ event: event._id }),
      Seat.deleteMany({ forMiqaat: event._id }),
      Waitlist.deleteMany({ event: event._id }),
    ]);

    await event.deleteOne();
    
    res.status(200).json({
      success: true,
      message: `Miqaat deleted along with ${passResult.deletedCount} pass(es), ${regResult.deletedCount} registration(s), ${seatResult.deletedCount} seat(s), and ${waitlistResult.deletedCount} waitlist(s).`,
    });
  } catch (error) {
    console.error('DeleteEvent error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { getEvents, getAllEventsAdmin, getEvent, createEvent, updateEvent, deleteEvent };
