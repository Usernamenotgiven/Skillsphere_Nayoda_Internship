import express from 'express';
import {
  createGig,
  getGigs,
  getGigById,
  updateGig,
  deleteGig,
} from '../controllers/gigController.js';
import { protect, authorize } from '../middlewares/auth.js';

const router = express.Router();

router.route('/')
  .post(protect, authorize('client'), createGig)
  .get(getGigs);

router.route('/:id')
  .get(getGigById)
  .put(protect, authorize('client'), updateGig)
  .delete(protect, authorize('client'), deleteGig);

export default router;
