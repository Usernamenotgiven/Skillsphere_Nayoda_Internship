import mongoose from 'mongoose';
import sendEmail from '../utils/sendEmail.js';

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

// Automatically send an email whenever a new Notification is created in the DB
notificationSchema.post('save', async function (doc) {
  try {
    // Check if it's a newly created document (not just an isRead update)
    if (doc.createdAt.getTime() === doc.updatedAt.getTime()) {
      await doc.populate('user', 'email name');
      
      if (doc.user && doc.user.email) {
        await sendEmail({
          email: doc.user.email,
          subject: `SkillSphere: ${doc.title}`,
          message: doc.body,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 10px;">
              <h2 style="color: #6d28d9; margin-top: 0;">${doc.title}</h2>
              <p style="color: #334155; font-size: 16px; line-height: 1.5;">Hello ${doc.user.name},</p>
              <p style="color: #334155; font-size: 16px; line-height: 1.5;">${doc.body}</p>
              ${doc.link ? `<a href="http://localhost:5173${doc.link}" style="display: inline-block; background: #7c3aed; color: #ffffff; padding: 10px 20px; text-decoration: none; border-radius: 6px; margin-top: 15px; font-weight: bold;">View Details</a>` : ''}
              <hr style="border: 0; border-top: 1px solid #e2e8f0; margin-top: 30px; margin-bottom: 20px;" />
              <p style="color: #94a3b8; font-size: 12px; margin: 0;">This is an automated notification from SkillSphere.</p>
            </div>
          `
        });
      }
    }
  } catch (err) {
    console.error('Error sending notification email:', err);
  }
});

const Notification = mongoose.model('Notification', notificationSchema);
export default Notification;
