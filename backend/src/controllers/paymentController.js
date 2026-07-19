import Payment from '../models/Payment.js';
import Gig from '../models/Gig.js';
import Proposal from '../models/Proposal.js';
import Notification from '../models/Notification.js';

// @desc    Escrow funds for a milestone
// @route   POST /api/payments/escrow
// @access  Private (Client only)
export const escrowPayment = async (req, res, next) => {
  try {
    const { gigId, proposalId, milestoneIndex } = req.body;

    if (!gigId || !proposalId || milestoneIndex === undefined) {
      return res.status(400).json({ success: false, message: 'Please provide gigId, proposalId, and milestoneIndex' });
    }

    const gig = await Gig.findById(gigId);
    if (!gig) {
      return res.status(404).json({ success: false, message: 'Gig listing not found' });
    }

    // Authorization check
    if (gig.client.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to fund this gig milestones' });
    }

    const proposal = await Proposal.findById(proposalId);
    if (!proposal) {
      return res.status(404).json({ success: false, message: 'Hired proposal not found' });
    }

    const milestone = gig.milestones[milestoneIndex];
    if (!milestone) {
      return res.status(404).json({ success: false, message: 'Milestone not found' });
    }

    // Create Escrow Transaction record
    const payment = await Payment.create({
      gig: gigId,
      proposal: proposalId,
      client: req.user.id,
      freelancer: proposal.freelancer,
      amount: milestone.amount,
      milestoneIndex,
      status: 'escrowed',
      transactionType: 'escrow',
    });

    // Update milestone status
    milestone.status = 'in-progress';
    await gig.save();

    // Create Notification for Freelancer
    await Notification.create({
      user: proposal.freelancer,
      title: 'Milestone Funded!',
      body: `Client funded the milestone "${milestone.title}" ($${milestone.amount}) in escrow. You can start working!`,
      type: 'payment_received',
      link: `/gigs/${gigId}`,
    });

    res.status(201).json({ success: true, payment, gig });
  } catch (error) {
    next(error);
  }
};

// @desc    Release escrowed funds to freelancer
// @route   POST /api/payments/release
// @access  Private (Client only)
export const releasePayment = async (req, res, next) => {
  try {
    const { gigId, milestoneIndex } = req.body;

    if (!gigId || milestoneIndex === undefined) {
      return res.status(400).json({ success: false, message: 'Please provide gigId and milestoneIndex' });
    }

    const gig = await Gig.findById(gigId);
    if (!gig) {
      return res.status(404).json({ success: false, message: 'Gig listing not found' });
    }

    // Authorization check
    if (gig.client.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    // Find the escrow record
    const escrowRecord = await Payment.findOne({
      gig: gigId,
      milestoneIndex,
      status: 'escrowed',
      transactionType: 'escrow',
    });

    if (!escrowRecord) {
      return res.status(400).json({ success: false, message: 'No escrowed payment found for this milestone' });
    }

    // Create Release Transaction record
    const payment = await Payment.create({
      gig: gigId,
      proposal: escrowRecord.proposal,
      client: req.user.id,
      freelancer: escrowRecord.freelancer,
      amount: escrowRecord.amount,
      milestoneIndex,
      status: 'released',
      transactionType: 'release',
    });

    // Mark escrow record as released
    escrowRecord.status = 'released';
    await escrowRecord.save();

    // Update milestone status
    const milestone = gig.milestones[milestoneIndex];
    milestone.status = 'paid';
    await gig.save();

    // Create Notification for Freelancer
    await Notification.create({
      user: escrowRecord.freelancer,
      title: 'Milestone Paid Out!',
      body: `Client approved and released $${escrowRecord.amount} for "${milestone.title}". Funds have been deposited!`,
      type: 'payment_received',
      link: `/gigs/${gigId}`,
    });

    res.status(200).json({ success: true, payment, gig });
  } catch (error) {
    next(error);
  }
};

// @desc    Refund escrowed payment back to client
// @route   POST /api/payments/refund
// @access  Private (Admin only)
export const refundPayment = async (req, res, next) => {
  try {
    const { paymentId } = req.body;

    const escrowRecord = await Payment.findById(paymentId);
    if (!escrowRecord) {
      return res.status(404).json({ success: false, message: 'Escrow payment record not found' });
    }

    if (escrowRecord.status !== 'escrowed') {
      return res.status(400).json({ success: false, message: 'Payment is not in escrow status' });
    }

    // Create Refund transaction
    const refund = await Payment.create({
      gig: escrowRecord.gig,
      proposal: escrowRecord.proposal,
      client: escrowRecord.client,
      freelancer: escrowRecord.freelancer,
      amount: escrowRecord.amount,
      milestoneIndex: escrowRecord.milestoneIndex,
      status: 'refunded',
      transactionType: 'refund',
    });

    // Mark escrow record as refunded
    escrowRecord.status = 'refunded';
    await escrowRecord.save();

    // Reset gig milestone status to pending
    const gig = await Gig.findById(escrowRecord.gig);
    if (gig && gig.milestones[escrowRecord.milestoneIndex]) {
      gig.milestones[escrowRecord.milestoneIndex].status = 'pending';
      await gig.save();
    }

    res.status(200).json({ success: true, refund });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user's complete transaction history
// @route   GET /api/payments/history
// @access  Private
export const getTransactionHistory = async (req, res, next) => {
  try {
    const query = {
      $or: [{ client: req.user.id }, { freelancer: req.user.id }],
    };

    const transactions = await Payment.find(query)
      .populate('gig', 'title')
      .populate('client', 'name email')
      .populate('freelancer', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: transactions.length, transactions });
  } catch (error) {
    next(error);
  }
};
