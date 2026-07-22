import express from 'express';
import {
  createProposal,
  getProposalsByGig,
  getMyProposals,
  updateProposalStatus,
} from '../controllers/proposalController.js';
import { protect, authorize } from '../middlewares/auth.js';
import { upload } from '../config/cloudinary.js';

const router = express.Router();

router.route('/')
  .post(protect, authorize('freelancer'), upload.single('file'), createProposal);

router.route('/my')
  .get(protect, authorize('freelancer'), getMyProposals);

router.route('/gig/:gigId')
  .get(protect, authorize('client'), getProposalsByGig);

router.route('/:id/status')
  .put(protect, authorize('client'), updateProposalStatus);

export default router;
