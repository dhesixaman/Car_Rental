import express from 'express';
import { checkAvailability, createBooking, getUserBookings, getOwnerBookings, changeBookingStatus } from '../controllers/bookingController.js';
import auth from '../middleware/auth.js';

const router = express.Router();

router.post('/check-availability', checkAvailability);
router.post('/create', auth, createBooking);
router.get('/user', auth, getUserBookings);
router.get('/owner', auth, getOwnerBookings);
router.post('/change-status', auth, changeBookingStatus);

export default router;
