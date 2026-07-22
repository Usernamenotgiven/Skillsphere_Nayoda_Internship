import Proposal from '../models/Proposal.js';
import Gig from '../models/Gig.js';
import Message from '../models/Message.js';
import Notification from '../models/Notification.js';

// @desc    Apply to a Gig (Submit Proposal)
// @route   POST /api/proposals
// @access  Private (Freelancer only)
export const createProposal = async (req, res, next) => {
  try {
    const { gigId, coverLetter, bidAmount, durationWeeks } = req.body;
    let fileUrl = req.body.fileUrl; // Fallback to body

    if (req.file && req.file.path) {
      fileUrl = req.file.path;
    }

    if (!gigId || !coverLetter || !bidAmount || !durationWeeks) {
      return res.status(400).json({ success: false, message: 'Please provide all details' });
    }

    // Verify Gig exists and is open
    const gig = await Gig.findById(gigId);
    if (!gig) {
      return res.status(404).json({ success: false, message: 'Gig post not found' });
    }
    if (gig.status !== 'open') {
      return res.status(400).json({ success: false, message: 'Gig is no longer open for proposals' });
    }

    // Check duplicate proposal
    const alreadyApplied = await Proposal.findOne({ gig: gigId, freelancer: req.user.id });
    if (alreadyApplied) {
      return res.status(400).json({ success: false, message: 'You have already applied to this gig' });
    }

    const proposal = await Proposal.create({
      gig: gigId,
      freelancer: req.user.id,
      coverLetter,
      bidAmount,
      durationWeeks,
      fileUrl,
    });

    res.status(201).json({ success: true, proposal });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all proposals for a client's Gig
// @route   GET /api/proposals/gig/:gigId
// @access  Private (Client owner only)
export const getProposalsByGig = async (req, res, next) => {
  try {
    const gig = await Gig.findById(req.params.gigId);

    if (!gig) {
      return res.status(404).json({ success: false, message: 'Gig post not found' });
    }

    // Ensure logged in user is client owner
    if (gig.client.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to view proposals for this gig' });
    }

    const proposals = await Proposal.find({ gig: req.params.gigId })
      .populate('freelancer', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: proposals.length, proposals });
  } catch (error) {
    next(error);
  }
};

// @desc    Get logged in freelancer's proposals
// @route   GET /api/proposals/my
// @access  Private (Freelancer only)
export const getMyProposals = async (req, res, next) => {
  try {
    const proposals = await Proposal.find({ freelancer: req.user.id })
      .populate({
        path: 'gig',
        select: 'title budgetMin budgetMax status client',
        populate: {
          path: 'client',
          select: 'name email',
        },
      })
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: proposals.length, proposals });
  } catch (error) {
    next(error);
  }
};

// @desc    Accept, Reject, or Negotiate a Proposal
// @route   PUT /api/proposals/:id/status
// @access  Private (Client only)
export const updateProposalStatus = async (req, res, next) => {
  try {
    const { status, clientMessage } = req.body;

    if (!status || !['accepted', 'rejected', 'negotiating'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid status update' });
    }

    const proposal = await Proposal.findById(req.id || req.params.id).populate('gig');
    if (!proposal) {
      return res.status(404).json({ success: false, message: 'Proposal not found' });
    }

    // Ensure user is the client who created the gig
    if (proposal.gig.client.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to modify this proposal' });
    }

    proposal.status = status;
    if (clientMessage) {
      proposal.clientMessage = clientMessage;
    }

    await proposal.save();

    // If proposal is accepted, transition Gig status to 'in-progress'
    if (status === 'accepted') {
      await Gig.findByIdAndUpdate(proposal.gig._id, { status: 'in-progress' });
      
      // Auto-reject other proposals for the same gig
      await Proposal.updateMany(
        { gig: proposal.gig._id, _id: { $ne: proposal._id } },
        { $set: { status: 'rejected', clientMessage: 'Another proposal was accepted for this gig.' } }
      );

      // Create a direct message connecting client and freelancer
      await Message.create({
        sender: req.user.id,
        receiver: proposal.freelancer,
        message: 'You have been selected for this Gig',
        gig: proposal.gig._id,
      });

      // Create a notification for the freelancer
      await Notification.create({
        user: proposal.freelancer,
        title: 'Proposal Accepted!',
        body: `Your proposal for the gig "${proposal.gig.title}" has been accepted!`,
        type: 'proposal_accepted',
        link: '/messages',
      });
    }

    res.status(200).json({ success: true, proposal });
  } catch (error) {
    next(error);
  }
};
