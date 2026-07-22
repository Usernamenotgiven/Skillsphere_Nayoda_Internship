import express from 'express';
import {
  sendMessage,
  getConversation,
  getConversations,
} from '../controllers/messageController.js';
import { protect } from '../middlewares/auth.js';
import { upload } from '../config/cloudinary.js';

const router = express.Router();

router.use(protect);

router.route('/')
  .post(upload.single('file'), sendMessage);

router.route('/conversations')
  .get(getConversations);

router.route('/:userId')
  .get(getConversation);

export default router;
