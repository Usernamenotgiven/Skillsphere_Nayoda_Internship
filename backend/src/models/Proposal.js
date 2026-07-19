import mongoose from 'mongoose';

const proposalSchema = new mongoose.Schema(
  {
    gig: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Gig',
      required: true,
    },
    freelancer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    coverLetter: {
      type: String,
      required: [true, 'Please add a cover letter'],
    },
    bidAmount: {
      type: Number,
      required: [true, 'Please add a bid amount'],
    },
    durationWeeks: {
      type: Number,
      required: [true, 'Please specify estimated duration in weeks'],
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'negotiating'],
      default: 'pending',
    },
    clientMessage: {
      type: String,
      trim: true,
    },
    fileUrl: String,
  },
  {
    timestamps: true,
  }
);

// Compound index to ensure a freelancer can only submit one proposal per gig
proposalSchema.index({ gig: 1, freelancer: 1 }, { unique: true });

const Proposal = mongoose.model('Proposal', proposalSchema);
export default Proposal;
