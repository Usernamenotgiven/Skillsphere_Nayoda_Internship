import express from 'express';
import {
  createReview,
  getUserReviews,
  getReviewableGigs,
} from '../controllers/reviewController.js';
import { protect } from '../middlewares/auth.js';

const router = express.Router();

router.route('/')
  .post(protect, createReview);

router.route('/reviewable')
  .get(protect, getReviewableGigs);

router.route('/user/:userId')
  .get(getUserReviews);

export default router;
