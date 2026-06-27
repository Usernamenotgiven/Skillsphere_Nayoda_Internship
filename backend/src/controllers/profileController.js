import Freelancer from '../models/Freelancer.js';
import Client from '../models/Client.js';
import { v2 as cloudinary } from 'cloudinary';

// Configure Cloudinary if keys exist
if (
  process.env.CLOUDINARY_CLOUD_NAME &&
  !process.env.CLOUDINARY_CLOUD_NAME.includes('placeholder')
) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

// @desc    Get current user's profile
// @route   GET /api/profile
// @access  Private
export const getProfile = async (req, res, next) => {
  try {
    let profile;

    if (req.user.role === 'freelancer') {
      profile = await Freelancer.findOne({ user: req.user.id }).populate('user', '-password');
    } else if (req.user.role === 'client') {
      profile = await Client.findOne({ user: req.user.id }).populate('user', '-password');
    } else {
      return res.status(400).json({ success: false, message: 'Invalid user role' });
    }

    if (!profile) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }

    res.status(200).json({ success: true, profile });
  } catch (error) {
    next(error);
  }
};

// @desc    Update profile
// @route   PUT /api/profile
// @access  Private
export const updateProfile = async (req, res, next) => {
  try {
    let profile;

    if (req.user.role === 'freelancer') {
      const {
        title,
        bio,
        skills,
        portfolio,
        certifications,
        experience,
        hourlyRate,
        availability,
      } = req.body;

      profile = await Freelancer.findOneAndUpdate(
        { user: req.user.id },
        {
          $set: {
            title,
            bio,
            skills,
            portfolio,
            certifications,
            experience,
            hourlyRate,
            availability,
          },
        },
        { new: true, runValidators: true }
      ).populate('user', '-password');
    } else if (req.user.role === 'client') {
      const { companyName, website, bio, location } = req.body;

      profile = await Client.findOneAndUpdate(
        { user: req.user.id },
        {
          $set: {
            companyName,
            website,
            bio,
            location,
          },
        },
        { new: true, runValidators: true }
      ).populate('user', '-password');
    } else {
      return res.status(400).json({ success: false, message: 'Invalid user role' });
    }

    if (!profile) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }

    res.status(200).json({ success: true, profile });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload file to Cloudinary / Mock file upload
// @route   POST /api/profile/upload
// @access  Private
export const uploadFile = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload a file' });
    }

    // Check if Cloudinary is configured
    if (
      process.env.CLOUDINARY_CLOUD_NAME &&
      !process.env.CLOUDINARY_CLOUD_NAME.includes('placeholder')
    ) {
      // Convert buffer to base64 data URI
      const fileFormat = req.file.mimetype.split('/')[1];
      const base64Data = req.file.buffer.toString('base64');
      const fileUri = `data:${req.file.mimetype};base64,${base64Data}`;

      const uploadResponse = await cloudinary.uploader.upload(fileUri, {
        resource_type: 'auto',
        folder: 'skillsphere',
      });

      return res.status(200).json({
        success: true,
        url: uploadResponse.secure_url,
      });
    } else {
      // Mock File Upload Response (returning a sample PDF/Image URL)
      console.log('Using mock file upload since Cloudinary is not configured.');
      const mockUrl = req.file.mimetype.startsWith('image')
        ? 'https://picsum.photos/400/300' // Mock Image
        : 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf'; // Mock PDF

      return res.status(200).json({
        success: true,
        url: mockUrl,
        message: 'Mock upload success. Install Cloudinary credentials for real storage.',
      });
    }
  } catch (error) {
    next(error);
  }
};
