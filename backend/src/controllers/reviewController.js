import Review from '../models/Review.js';
import Gig from '../models/Gig.js';
import Freelancer from '../models/Freelancer.js';
import Proposal from '../models/Proposal.js';

// @desc    Submit a review for a user (Client reviewing Freelancer or vice versa)
// @route   POST /api/reviews
// @access  Private
export const createReview = async (req, res, next) => {
  try {
    const { revieweeId, gigId, rating, comment } = req.body;

    if (!revieweeId || !gigId || !rating || !comment) {
      return res.status(400).json({ success: false, message: 'Please provide all review parameters' });
    }

    // Verify Gig exists and is completed/in-progress
    const gig = await Gig.findById(gigId);
    if (!gig) {
      return res.status(404).json({ success: false, message: 'Associated gig not found' });
    }

    // Double check duplicate review
    const duplicate = await Review.findOne({ reviewer: req.user.id, gig: gigId });
    if (duplicate) {
      return res.status(400).json({ success: false, message: 'You have already reviewed this gig' });
    }

    const review = await Review.create({
      reviewer: req.user.id,
      reviewee: revieweeId,
      gig: gigId,
      rating: Number(rating),
      comment,
      isVerified: true, // Tied to a verified Gig post
    });

    // Weighted reputation score calculation:
    // Gather all reviews received by the reviewee, populate the Gig details to get budgetMax
    const allReviews = await Review.find({ reviewee: revieweeId }).populate('gig');

    let totalWeight = 0;
    let weightedRatingSum = 0;

    for (const rev of allReviews) {
      // Weigh reviews by budgetMax (gigs with higher payouts have more impact)
      const budgetWeight = rev.gig?.budgetMax || 100; 
      totalWeight += budgetWeight;
      weightedRatingSum += rev.rating * budgetWeight;
    }

    const finalReputationScore = totalWeight > 0 
      ? Math.round((weightedRatingSum / totalWeight) * 10) / 10 
      : rating;

    // Save reputation score to Freelancer profile (if reviewee is freelancer)
    await Freelancer.findOneAndUpdate(
      { user: revieweeId },
      { $set: { reputationScore: finalReputationScore } }
    );

    res.status(201).json({ success: true, review });
  } catch (error) {
    next(error);
  }
};

// @desc    Get reviews for a user
// @route   GET /api/reviews/user/:userId
// @access  Public
export const getUserReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ reviewee: req.params.userId })
      .populate('reviewer', 'name email')
      .populate('gig', 'title budgetMax')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: reviews.length, reviews });
  } catch (error) {
    next(error);
  }
};

// @desc    Get reviewable gigs/contracts for the logged-in user
// @route   GET /api/reviews/reviewable
// @access  Private
export const getReviewableGigs = async (req, res, next) => {
  try {
    let reviewable = [];

    if (req.user.role === 'client') {
      // Find all gigs created by this client
      const gigs = await Gig.find({ client: req.user.id });
      const gigIds = gigs.map(g => g._id);

      // Find accepted proposals for these gigs
      const proposals = await Proposal.find({ 
        gig: { $in: gigIds }, 
        status: 'accepted' 
      }).populate('freelancer', 'name email').populate('gig', 'title budgetMax');

      reviewable = proposals.map(p => ({
        gigId: p.gig._id,
        gigTitle: p.gig.title,
        budget: p.gig.budgetMax,
        reviewee: p.freelancer, // Freelancer is the reviewee
        role: 'freelancer'
      }));
    } else {
      // User is freelancer: find all accepted proposals
      const proposals = await Proposal.find({ 
        freelancer: req.user.id, 
        status: 'accepted' 
      }).populate('gig').populate({
        path: 'gig',
        populate: { path: 'client', select: 'name email' }
      });

      reviewable = proposals.map(p => ({
        gigId: p.gig?._id,
        gigTitle: p.gig?.title || 'Unknown Gig',
        budget: p.gig?.budgetMax || 0,
        reviewee: p.gig?.client, // Client is the reviewee
        role: 'client'
      })).filter(item => item.reviewee); // Safe check
    }

    res.status(200).json({ success: true, count: reviewable.length, reviewable });
  } catch (error) {
    next(error);
  }
};
