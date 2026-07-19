import express from 'express';
import {
  escrowPayment,
  releasePayment,
  refundPayment,
  getTransactionHistory,
} from '../controllers/paymentController.js';
import { protect, authorize } from '../middlewares/auth.js';

const router = express.Router();

router.use(protect);

router.post('/escrow', authorize('client'), escrowPayment);
router.post('/release', authorize('client'), releasePayment);
router.post('/refund', authorize('admin'), refundPayment);
router.get('/history', getTransactionHistory);

export default router;
