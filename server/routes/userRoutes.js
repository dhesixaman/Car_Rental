import express from 'express';
import { register, login, getUserData, getAllCars } from '../controllers/userController.js';
import auth from '../middleware/auth.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/data', auth, getUserData);
router.get('/cars', getAllCars);

export default router;
