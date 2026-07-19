import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    reviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reviewee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    gig: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Gig',
      required: true,
    },
    rating: {
      type: Number,
      required: [true, 'Please add a rating between 1 and 5'],
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      required: [true, 'Please add a comment review'],
      trim: true,
    },
    isVerified: {
      type: Boolean,
      default: true, // Verified reviews because it links to a completed Gig
    },
    isFlagged: {
      type: Boolean,
      default: false, // Used for fraud detection/filtering fake reviews
    },
  },
  {
    timestamps: true,
  }
);

// Compound index so a user can only leave one review per gig
reviewSchema.index({ reviewer: 1, gig: 1 }, { unique: true });

const Review = mongoose.model('Review', reviewSchema);
export default Review;
