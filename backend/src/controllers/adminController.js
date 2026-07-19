import User from '../models/User.js';
import Gig from '../models/Gig.js';
import Payment from '../models/Payment.js';

// @desc    Get Platform Admin Analytics
// @route   GET /api/admin/analytics
// @access  Private (Admin only)
export const getPlatformAnalytics = async (req, res, next) => {
  try {
    // 1. Total funds currently held in Escrow
    const escrowTransactions = await Payment.find({ status: 'escrowed', transactionType: 'escrow' });
    const totalEscrowedFunds = escrowTransactions.reduce((acc, t) => acc + t.amount, 0);

    // 2. Platform revenue (10% commission on released milestones)
    const releasedTransactions = await Payment.find({ status: 'released', transactionType: 'release' });
    const totalReleasedAmount = releasedTransactions.reduce((acc, t) => acc + t.amount, 0);
    const platformRevenue = Math.round(totalReleasedAmount * 0.1 * 100) / 100;

    // 3. User distribution
    const clientCount = await User.countDocuments({ role: 'client' });
    const freelancerCount = await User.countDocuments({ role: 'freelancer' });
    const adminCount = await User.countDocuments({ role: 'admin' });

    // 4. Gig listing analytics
    const openGigs = await Gig.countDocuments({ status: 'open' });
    const inProgressGigs = await Gig.countDocuments({ status: 'in-progress' });
    const completedGigs = await Gig.countDocuments({ status: 'completed' });

    // 5. Job Success Rate calculation (percentage of completed/paid milestones over total created)
    const gigs = await Gig.find();
    let totalMilestones = 0;
    let completedMilestones = 0;

    for (const gig of gigs) {
      if (gig.milestones && gig.milestones.length > 0) {
        totalMilestones += gig.milestones.length;
        completedMilestones += gig.milestones.filter(m => m.status === 'completed' || m.status === 'paid').length;
      }
    }

    const jobSuccessRate = totalMilestones > 0 
      ? Math.round((completedMilestones / totalMilestones) * 100) 
      : 100;

    // 6. Recent Transaction Auditing Log
    const recentPayments = await Payment.find()
      .populate('gig', 'title')
      .populate('client', 'name email')
      .populate('freelancer', 'name email')
      .sort({ createdAt: -1 })
      .limit(10);

    res.status(200).json({
      success: true,
      analytics: {
        totalEscrowedFunds,
        platformRevenue,
        users: {
          clientCount,
          freelancerCount,
          adminCount,
          total: clientCount + freelancerCount + adminCount,
        },
        gigs: {
          openGigs,
          inProgressGigs,
          completedGigs,
          total: openGigs + inProgressGigs + completedGigs,
        },
        jobSuccessRate,
        recentPayments,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all users list
// @route   GET /api/admin/users
// @access  Private (Admin only)
export const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: users.length, users });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle user suspension status
// @route   PUT /api/admin/users/:id/suspend
// @access  Private (Admin only)
export const toggleUserSuspension = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Admins cannot suspend themselves
    if (user._id.toString() === req.user.id) {
      return res.status(400).json({ success: false, message: 'Admins cannot suspend their own account' });
    }

    user.isSuspended = !user.isSuspended;
    await user.save();

    res.status(200).json({ success: true, user });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle freelancer verification badge
// @route   PUT /api/admin/users/:id/verify
// @access  Private (Admin only)
export const verifyFreelancer = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.isVerified = !user.isVerified;
    await user.save();

    res.status(200).json({ success: true, user });
  } catch (error) {
    next(error);
  }
};
