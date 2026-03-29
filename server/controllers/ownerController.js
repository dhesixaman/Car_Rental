import User from '../models/User.js';
import Car from '../models/Car.js';
import Booking from '../models/Booking.js';
import imagekit from '../config/imagekit.js';

// @desc    Change user role to owner
// @route   POST /api/owner/change-role
export const changeRole = async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.role = 'owner';
    await user.save();

    res.json({ success: true, message: 'Role changed to owner successfully', user: { _id: user._id, name: user.name, email: user.email, role: user.role, image: user.image } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Add a new car (with image upload to ImageKit)
// @route   POST /api/owner/add-car
export const addCar = async (req, res) => {
  try {
    const { brand, model, year, category, seatingCapacity, fuelType, transmission, pricePerDay, location, description } = req.body;

    if (!brand || !model || !year || !category || !seatingCapacity || !fuelType || !transmission || !pricePerDay || !location) {
      return res.status(400).json({ success: false, message: 'Please provide all required fields' });
    }

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload a car image' });
    }

    // Upload image to ImageKit
    const uploadResponse = await imagekit.upload({
      file: req.file.buffer,
      fileName: `car_${Date.now()}.webp`,
      folder: '/car-rental',
      transformation: {
        pre: 'f-webp',
      },
    });

    const car = await Car.create({
      owner: req.userId,
      brand,
      model,
      image: uploadResponse.url,
      year: Number(year),
      category,
      seatingCapacity: Number(seatingCapacity),
      fuelType,
      transmission,
      pricePerDay: Number(pricePerDay),
      location,
      description: description || '',
    });

    res.status(201).json({ success: true, message: 'Car added successfully', car });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get owner dashboard metrics
// @route   GET /api/owner/dashboard
export const getDashboard = async (req, res) => {
  try {
    const ownerId = req.userId;

    const totalCars = await Car.countDocuments({ owner: ownerId });
    const totalBookings = await Booking.countDocuments({ owner: ownerId });
    const pendingBookings = await Booking.countDocuments({ owner: ownerId, status: 'pending' });
    const confirmedBookings = await Booking.countDocuments({ owner: ownerId, status: 'confirmed' });

    // Monthly revenue (current month)
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    const monthlyRevenueResult = await Booking.aggregate([
      {
        $match: {
          owner: ownerId,
          status: 'confirmed',
          createdAt: { $gte: startOfMonth, $lte: endOfMonth },
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$price' },
        },
      },
    ]);

    const monthlyRevenue = monthlyRevenueResult.length > 0 ? monthlyRevenueResult[0].total : 0;

    // Recent bookings
    const recentBookings = await Booking.find({ owner: ownerId })
      .populate('car', 'brand model image')
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .limit(5);

    res.json({
      success: true,
      dashboard: {
        totalCars,
        totalBookings,
        pendingBookings,
        confirmedBookings,
        monthlyRevenue,
        recentBookings,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Toggle car availability
// @route   POST /api/owner/toggle-car
export const toggleCar = async (req, res) => {
  try {
    const { carId } = req.body;

    const car = await Car.findById(carId);
    if (!car) {
      return res.status(404).json({ success: false, message: 'Car not found' });
    }

    if (car.owner.toString() !== req.userId) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    car.isAvailable = !car.isAvailable;
    await car.save();

    res.json({ success: true, message: `Car is now ${car.isAvailable ? 'available' : 'unavailable'}`, car });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete a car
// @route   POST /api/owner/delete-car
export const deleteCar = async (req, res) => {
  try {
    const { carId } = req.body;

    const car = await Car.findById(carId);
    if (!car) {
      return res.status(404).json({ success: false, message: 'Car not found' });
    }

    if (car.owner.toString() !== req.userId) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    await Car.findByIdAndDelete(carId);

    res.json({ success: true, message: 'Car deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update car image
// @route   POST /api/owner/update-image
export const updateImage = async (req, res) => {
  try {
    const { carId } = req.body;

    const car = await Car.findById(carId);
    if (!car) {
      return res.status(404).json({ success: false, message: 'Car not found' });
    }

    if (car.owner.toString() !== req.userId) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload a new image' });
    }

    const uploadResponse = await imagekit.upload({
      file: req.file.buffer,
      fileName: `car_${Date.now()}.webp`,
      folder: '/car-rental',
      transformation: {
        pre: 'f-webp',
      },
    });

    car.image = uploadResponse.url;
    await car.save();

    res.json({ success: true, message: 'Image updated successfully', car });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
