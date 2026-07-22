import Message from '../models/Message.js';
import User from '../models/User.js';
import Gig from '../models/Gig.js';
import Proposal from '../models/Proposal.js';

// @desc    Send a message
// @route   POST /api/messages
// @access  Private
export const sendMessage = async (req, res, next) => {
  try {
    const { receiverId, message, gigId } = req.body;
    let fileUrl = req.body.fileUrl; // Fallback to body if provided (e.g. from a different upload flow)
    
    // If multer processed a file upload, use that Cloudinary URL
    if (req.file && req.file.path) {
      fileUrl = req.file.path;
    }

    if (!receiverId || (!message && !fileUrl)) {
      return res.status(400).json({ success: false, message: 'Please provide receiver and message content' });
    }

    const newMessage = await Message.create({
      sender: req.user.id,
      receiver: receiverId,
      message,
      fileUrl,
      gig: gigId || undefined,
    });

    res.status(201).json({ success: true, message: newMessage });
  } catch (error) {
    next(error);
  }
};

export const getConversation = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { gigId } = req.query;

    let query = {};
    if (gigId && gigId !== 'undefined') {
      query = { gig: gigId };
    } else {
      query = {
        $or: [
          { sender: req.user.id, receiver: userId },
          { sender: userId, receiver: req.user.id },
        ],
        gig: { $exists: false },
      };
    }

    const messages = await Message.find(query)
      .sort({ createdAt: 1 })
      .populate('sender', 'name email')
      .populate('receiver', 'name email')
      .populate('gig');

    // Find project details context
    let projectDetails = null;
    const finalGigId = (gigId && gigId !== 'undefined') ? gigId : (messages.find(m => m.gig)?.gig?._id);

    if (finalGigId) {
      const gig = await Gig.findById(finalGigId).populate('client', 'name email');
      if (gig) {
        const proposal = await Proposal.findOne({
          gig: finalGigId,
          status: 'accepted',
        }).populate('freelancer', 'name email');

        projectDetails = {
          gig,
          proposal,
        };
      }
    }

    // Mark messages from other user as read
    await Message.updateMany(
      { sender: userId, receiver: req.user.id, isRead: false, ...(gigId && gigId !== 'undefined' ? { gig: gigId } : {}) },
      { $set: { isRead: true } }
    );

    res.status(200).json({ success: true, messages, projectDetails });
  } catch (error) {
    next(error);
  }
};

// @desc    Get list of active conversations (Inbox)
// @route   GET /api/messages/conversations
// @access  Private
export const getConversations = async (req, res, next) => {
  try {
    // Find all messages involving the logged in user
    const messages = await Message.find({
      $or: [{ sender: req.user.id }, { receiver: req.user.id }],
    })
      .sort({ createdAt: -1 })
      .populate('sender', 'name email')
      .populate('receiver', 'name email')
      .populate('gig');

    const conversationsMap = new Map();

    for (const msg of messages) {
      const otherUser = msg.sender._id.toString() === req.user.id ? msg.receiver : msg.sender;
      const otherUserId = otherUser._id.toString();

      // Separate conversations by gig context if present, otherwise group generally by user
      const key = msg.gig ? `${otherUserId}_${msg.gig._id.toString()}` : otherUserId;

      if (!conversationsMap.has(key)) {
        conversationsMap.set(key, {
          user: otherUser,
          gig: msg.gig || null,
          lastMessage: msg.message || 'Sent a file',
          lastMessageAt: msg.createdAt,
          isRead: msg.sender._id.toString() === req.user.id ? true : msg.isRead,
        });
      }
    }

    const conversations = Array.from(conversationsMap.values());

    res.status(200).json({ success: true, conversations });
  } catch (error) {
    next(error);
  }
};
