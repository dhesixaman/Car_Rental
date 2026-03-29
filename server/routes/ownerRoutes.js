import express from 'express';
import multer from 'multer';
import { changeRole, addCar, getDashboard, toggleCar, deleteCar, updateImage } from '../controllers/ownerController.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// Multer config for memory storage (buffer for ImageKit upload)
const storage = multer.memoryStorage();
const upload = multer({ storage });

router.post('/change-role', auth, changeRole);
router.post('/add-car', auth, upload.single('image'), addCar);
router.get('/dashboard', auth, getDashboard);
router.post('/toggle-car', auth, toggleCar);
router.post('/delete-car', auth, deleteCar);
router.post('/update-image', auth, upload.single('image'), updateImage);

export default router;
