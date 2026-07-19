import Message from '../models/Message.js';
import User from '../models/User.js';
import Gig from '../models/Gig.js';
import Proposal from '../models/Proposal.js';

// @desc    Send a message
// @route   POST /api/messages
// @access  Private
export const sendMessage = async (req, res, next) => {
  try {
    const { receiverId, message, fileUrl } = req.body;

    if (!receiverId || (!message && !fileUrl)) {
      return res.status(400).json({ success: false, message: 'Please provide receiver and message content' });
    }

    const newMessage = await Message.create({
      sender: req.user.id,
      receiver: receiverId,
      message,
      fileUrl,
    });

    res.status(201).json({ success: true, message: newMessage });
  } catch (error) {
    next(error);
  }
};

// @desc    Get conversation history with a user
// @route   GET /api/messages/:userId
// @access  Private
export const getConversation = async (req, res, next) => {
  try {
    const messages = await Message.find({
      $or: [
        { sender: req.user.id, receiver: req.params.userId },
        { sender: req.params.userId, receiver: req.user.id },
      ],
    })
      .sort({ createdAt: 1 })
      .populate('sender', 'name email')
      .populate('receiver', 'name email')
      .populate('gig');

    // Find the first message that has an associated gig
    const messageWithGig = messages.find(m => m.gig);
    let projectDetails = null;

    if (messageWithGig) {
      const gigId = messageWithGig.gig._id || messageWithGig.gig;
      const gig = await Gig.findById(gigId).populate('client', 'name email');
      if (gig) {
        const proposal = await Proposal.findOne({
          gig: gigId,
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
      { sender: req.params.userId, receiver: req.user.id, isRead: false },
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
      .populate('receiver', 'name email');

    const conversationsMap = new Map();

    for (const msg of messages) {
      const otherUser = msg.sender._id.toString() === req.user.id ? msg.receiver : msg.sender;
      const otherUserId = otherUser._id.toString();

      if (!conversationsMap.has(otherUserId)) {
        conversationsMap.set(otherUserId, {
          user: otherUser,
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
