import { v2 as cloudinary } from 'cloudinary';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import multer from 'multer';
import dotenv from 'dotenv';

// Ensure env variables are loaded if this runs independently
dotenv.config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: async (req, file) => {
    // If it's an image, let Cloudinary process it as an image. 
    // If it's a pdf/doc, we MUST use 'raw' so it doesn't get corrupted or treated as a picture.
    let resource_type = 'auto';
    if (file.mimetype === 'application/pdf' || file.mimetype.includes('document') || file.mimetype.includes('msword')) {
      resource_type = 'raw';
    }

    // For raw files (PDFs/Docs), Cloudinary ignores 'format' but respects the original filename if configured
    let public_id = undefined;
    if (resource_type === 'raw') {
      public_id = file.originalname;
    }

    return {
      folder: 'skillsphere_documents',
      allowed_formats: ['jpg', 'png', 'jpeg', 'pdf', 'doc', 'docx'],
      resource_type: resource_type,
      public_id: public_id,
    };
  },
});

const upload = multer({ storage: storage });

export { cloudinary, upload };
