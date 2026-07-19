import express from 'express';
import {
  getPlatformAnalytics,
  getAllUsers,
  toggleUserSuspension,
  verifyFreelancer,
} from '../controllers/adminController.js';
import { protect, authorize } from '../middlewares/auth.js';

const router = express.Router();

router.use(protect);
router.use(authorize('admin'));

router.get('/analytics', getPlatformAnalytics);
router.get('/users', getAllUsers);
router.put('/users/:id/suspend', toggleUserSuspension);
router.put('/users/:id/verify', verifyFreelancer);

export default router;
