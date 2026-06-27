import express from 'express';
import multer from 'multer';
import {
  getProfile,
  updateProfile,
  uploadFile,
} from '../controllers/profileController.js';
import { protect } from '../middlewares/auth.js';

const router = express.Router();

// Multer memory storage configuration (keeps files in buffer for Cloudinary upload)
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    // Allow images and PDFs
    if (
      file.mimetype.startsWith('image/') ||
      file.mimetype === 'application/pdf'
    ) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only images and PDFs are allowed.'));
    }
  },
});

router.get('/', protect, getProfile);
router.put('/', protect, updateProfile);
router.post('/upload', protect, upload.single('file'), uploadFile);

export default router;
