import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    body: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: ['gig_posted', 'proposal_accepted', 'payment_received', 'review_added', 'new_message'],
      required: true,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    link: String, // Optional URL to redirect to in UI
  },
  {
    timestamps: true,
  }
);

const Notification = mongoose.model('Notification', notificationSchema);
export default Notification;
