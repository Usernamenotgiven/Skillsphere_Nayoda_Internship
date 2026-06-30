import mongoose from 'mongoose';

const milestoneSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please add a milestone title'],
    trim: true,
  },
  description: String,
  amount: {
    type: Number,
    required: [true, 'Please add a milestone amount'],
  },
  status: {
    type: String,
    enum: ['pending', 'in-progress', 'completed', 'paid'],
    default: 'pending',
  },
});

const gigSchema = new mongoose.Schema(
  {
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Please add a gig title'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Please add a gig description'],
    },
    location: {
      type: String,
      required: [true, 'Please add a location for hyperlocal matching'],
      trim: true,
    },
    skillsRequired: {
      type: [String],
      required: [true, 'Please specify required skills'],
    },
    budgetMin: {
      type: Number,
      required: [true, 'Please specify minimum budget'],
    },
    budgetMax: {
      type: Number,
      required: [true, 'Please specify maximum budget'],
    },
    milestones: [milestoneSchema],
    status: {
      type: String,
      enum: ['open', 'in-progress', 'completed', 'cancelled'],
      default: 'open',
    },
    invitedFreelancers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    attachments: [String],
  },
  {
    timestamps: true,
  }
);

// Create index on location and skills for advanced search capability
gigSchema.index({ location: 'text', skillsRequired: 'text' });

const Gig = mongoose.model('Gig', gigSchema);
export default Gig;
