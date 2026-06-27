import mongoose from 'mongoose';

const skillSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  proficiency: {
    type: String,
    enum: ['beginner', 'intermediate', 'expert'],
    default: 'intermediate',
  },
});

const portfolioItemSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
  },
  description: String,
  projectLink: String,
  mediaUrl: String,
});

const certificationSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  issuer: String,
  dateObtained: Date,
});

const experienceSchema = new mongoose.Schema({
  company: {
    type: String,
    required: true,
  },
  position: {
    type: String,
    required: true,
  },
  startDate: {
    type: Date,
    required: true,
  },
  endDate: Date, // Null if currently working here
  description: String,
});

const freelancerSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    title: {
      type: String,
      trim: true,
    },
    bio: {
      type: String,
      trim: true,
    },
    skills: [skillSchema],
    portfolio: [portfolioItemSchema],
    resumeUrl: String,
    certifications: [certificationSchema],
    experience: [experienceSchema],
    hourlyRate: {
      type: Number,
      default: 0,
    },
    availability: {
      isAvailable: {
        type: Boolean,
        default: true,
      },
      slots: [
        {
          day: {
            type: String,
            enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
          },
          startTime: String, // e.g. "09:00"
          endTime: String,   // e.g. "17:00"
        },
      ],
    },
    verificationBadge: {
      type: Boolean,
      default: false,
    },
    reputationScore: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

const Freelancer = mongoose.model('Freelancer', freelancerSchema);
export default Freelancer;
