import Booking from '../models/Booking.js';
import Car from '../models/Car.js';

// @desc    Check car availability for given dates
// @route   POST /api/bookings/check-availability
export const checkAvailability = async (req, res) => {
  try {
    const { carId, pickupDate, returnDate } = req.body;

    if (!carId || !pickupDate || !returnDate) {
      return res.status(400).json({ success: false, message: 'Please provide carId, pickupDate, and returnDate' });
    }

    const pickup = new Date(pickupDate);
    const returnD = new Date(returnDate);

    if (pickup >= returnD) {
      return res.status(400).json({ success: false, message: 'Return date must be after pickup date' });
    }

    // Check for overlapping bookings that are not cancelled
    const conflictingBooking = await Booking.findOne({
      car: carId,
      status: { $ne: 'cancelled' },
      $or: [
        { pickupDate: { $lt: returnD }, returnDate: { $gt: pickup } },
      ],
    });

    if (conflictingBooking) {
      return res.json({ success: true, available: false, message: 'Car is not available for the selected dates' });
    }

    res.json({ success: true, available: true, message: 'Car is available for the selected dates' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create a new booking
// @route   POST /api/bookings/create
export const createBooking = async (req, res) => {
  try {
    const { carId, pickupDate, returnDate } = req.body;
    const userId = req.userId;

    if (!carId || !pickupDate || !returnDate) {
      return res.status(400).json({ success: false, message: 'Please provide all booking details' });
    }

    const car = await Car.findById(carId);
    if (!car) {
      return res.status(404).json({ success: false, message: 'Car not found' });
    }

    if (!car.isAvailable) {
      return res.status(400).json({ success: false, message: 'Car is not available' });
    }

    const pickup = new Date(pickupDate);
    const returnD = new Date(returnDate);

    if (pickup >= returnD) {
      return res.status(400).json({ success: false, message: 'Return date must be after pickup date' });
    }

    // Check for conflicts
    const conflictingBooking = await Booking.findOne({
      car: carId,
      status: { $ne: 'cancelled' },
      $or: [
        { pickupDate: { $lt: returnD }, returnDate: { $gt: pickup } },
      ],
    });

    if (conflictingBooking) {
      return res.status(400).json({ success: false, message: 'Car is already booked for these dates' });
    }

    // Calculate total price
    const days = Math.ceil((returnD - pickup) / (1000 * 60 * 60 * 24));
    const totalPrice = days * car.pricePerDay;

    const booking = await Booking.create({
      car: carId,
      user: userId,
      owner: car.owner,
      pickupDate: pickup,
      returnDate: returnD,
      price: totalPrice,
    });

    res.status(201).json({ success: true, message: 'Booking created successfully', booking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all bookings for logged-in user
// @route   GET /api/bookings/user
export const getUserBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.userId })
      .populate('car', 'brand model image pricePerDay location')
      .populate('owner', 'name email')
      .sort({ createdAt: -1 });

    res.json({ success: true, bookings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all bookings for owner's cars
// @route   GET /api/bookings/owner
export const getOwnerBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ owner: req.userId })
      .populate('car', 'brand model image pricePerDay location')
      .populate('user', 'name email')
      .sort({ createdAt: -1 });

    res.json({ success: true, bookings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Change booking status (owner only)
// @route   POST /api/bookings/change-status
export const changeBookingStatus = async (req, res) => {
  try {
    const { bookingId, status } = req.body;

    if (!bookingId || !status) {
      return res.status(400).json({ success: false, message: 'Please provide bookingId and status' });
    }

    if (!['confirmed', 'cancelled'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status. Must be confirmed or cancelled.' });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (booking.owner.toString() !== req.userId) {
      return res.status(403).json({ success: false, message: 'Not authorized to change this booking status' });
    }

    booking.status = status;
    await booking.save();

    res.json({ success: true, message: `Booking ${status} successfully`, booking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
