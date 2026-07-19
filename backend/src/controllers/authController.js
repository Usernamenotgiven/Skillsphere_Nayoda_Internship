import User from '../models/User.js';
import Freelancer from '../models/Freelancer.js';
import Client from '../models/Client.js';
import sendEmail from '../utils/sendEmail.js';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';

// Helper to generate token & set cookie
const sendTokenResponse = (user, statusCode, res) => {
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE,
  });

  const cookieOptions = {
    expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    httpOnly: true,
    sameSite: 'strict',
  };

  if (process.env.NODE_ENV === 'production') {
    cookieOptions.secure = true;
  }

  // Remove password from response
  user.password = undefined;

  res
    .status(statusCode)
    .cookie('token', token, cookieOptions)
    .json({
      success: true,
      token,
      user,
    });
};

// Generate 6-digit random code
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
export const register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    // Validation
    if (!name || !email || !password || !role) {
      return res.status(400).json({ success: false, message: 'Please provide all details' });
    }

    if (!['client', 'freelancer'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role selected' });
    }

    // Check if email already registered
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    // Generate Verification Code
    const otp = generateOTP();
    const otpExpire = new Date(Date.now() + 15 * 60 * 1000); // 15 mins

    // Create User
    const user = await User.create({
      name,
      email,
      password,
      role,
      verificationToken: otp,
      verificationTokenExpire: otpExpire,
    });

    // Create Empty Profile linked to this User
    if (role === 'freelancer') {
      await Freelancer.create({ user: user._id });
    } else if (role === 'client') {
      await Client.create({ user: user._id });
    }

    // Send Verification Email
    const message = `Welcome to SkillSphere! Use the following 6-digit verification code to verify your account:\n\n${otp}\n\nThis code will expire in 15 minutes.`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <h2 style="color: #7c3aed; text-align: center;">Verify Your Account</h2>
        <p>Hi ${name},</p>
        <p>Thank you for registering at SkillSphere. Please use the verification code below to activate your account:</p>
        <div style="background-color: #f5f3ff; border: 1px dashed #7c3aed; font-size: 24px; font-weight: bold; text-align: center; padding: 12px; margin: 20px 0; letter-spacing: 4px; color: #7c3aed;">
          ${otp}
        </div>
        <p style="font-size: 12px; color: #71717a;">This code will expire in 15 minutes. If you did not sign up for this account, please ignore this email.</p>
      </div>
    `;

    try {
      await sendEmail({
        email: user.email,
        subject: 'Verify your SkillSphere Account',
        message,
        html,
      });
    } catch (err) {
      console.error('Email send failure:', err);
    }

    res.status(201).json({
      success: true,
      message: 'Registration successful. Verification email sent.',
      email: user.email,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify email token
// @route   POST /api/auth/verify-email
// @access  Public
export const verifyEmail = async (req, res, next) => {
  try {
    const { email, code } = req.body;

    if (!email || !code) {
      return res.status(400).json({ success: false, message: 'Please provide email and verification code' });
    }

    const user = await User.findOne({
      email,
      verificationToken: code,
      verificationTokenExpire: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired verification code' });
    }

    user.isVerified = true;
    user.verificationToken = undefined;
    user.verificationTokenExpire = undefined;
    await user.save();

    sendTokenResponse(user, 200, res);
  } catch (error) {
    next(error);
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
export const login = async (req, res, next) => {
  try {
    const { email, password, twoFactorCode } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    // Find user & include password
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Verify password
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Check if account is suspended
    if (user.isSuspended) {
      return res.status(403).json({ success: false, message: 'Your account has been suspended by the administrator.' });
    }

    // Check email verification status
    if (!user.isVerified) {
      return res.status(403).json({
        success: false,
        message: 'Account not verified. Please verify your email first.',
        notVerified: true,
        email: user.email,
      });
    }

    // Two-Factor Authentication Flow
    if (user.twoFactorEnabled) {
      if (!twoFactorCode) {
        // Send a 2FA OTP code via email
        const otp = generateOTP();
        user.verificationToken = otp;
        user.verificationTokenExpire = new Date(Date.now() + 10 * 60 * 1000); // 10 mins
        await user.save();

        const message = `Your SkillSphere 2FA Code is: ${otp}`;
        const html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
            <h2 style="color: #7c3aed; text-align: center;">2FA Verification Required</h2>
            <p>Please enter the following authentication code to complete your login:</p>
            <div style="background-color: #f5f3ff; border: 1px dashed #7c3aed; font-size: 24px; font-weight: bold; text-align: center; padding: 12px; margin: 20px 0; letter-spacing: 4px; color: #7c3aed;">
              ${otp}
            </div>
          </div>
        `;
        
        try {
          await sendEmail({
            email: user.email,
            subject: 'SkillSphere Login 2FA Code',
            message,
            html,
          });
        } catch (err) {
          console.error(err);
        }

        return res.status(200).json({
          success: true,
          twoFactorRequired: true,
          email: user.email,
          message: '2FA authentication code sent to email',
        });
      } else {
        // Verify 2FA code
        if (
          user.verificationToken !== twoFactorCode ||
          user.verificationTokenExpire < Date.now()
        ) {
          return res.status(400).json({ success: false, message: 'Invalid or expired 2FA code' });
        }

        user.verificationToken = undefined;
        user.verificationTokenExpire = undefined;
        await user.save();
      }
    }

    sendTokenResponse(user, 200, res);
  } catch (error) {
    next(error);
  }
};

// @desc    Google Social Login
// @route   POST /api/auth/google
// @access  Public
export const googleLogin = async (req, res, next) => {
  try {
    const { name, email, googleId, role } = req.body;

    if (!email || !googleId || !name) {
      return res.status(400).json({ success: false, message: 'Incomplete Google account details' });
    }

    let user = await User.findOne({ email });

    if (!user) {
      // Create new user if not exists
      if (!role) {
        return res.status(400).json({
          success: false,
          roleRequired: true,
          message: 'Role required to complete Google Registration',
        });
      }

      user = await User.create({
        name,
        email,
        googleId,
        role,
        isVerified: true, // Google accounts are pre-verified
      });

      // Create profile
      if (role === 'freelancer') {
        await Freelancer.create({ user: user._id });
      } else if (role === 'client') {
        await Client.create({ user: user._id });
      }
    } else {
      // Link Google ID if not already linked
      if (!user.googleId) {
        user.googleId = googleId;
        user.isVerified = true;
        await user.save();
      }
    }

    sendTokenResponse(user, 200, res);
  } catch (error) {
    next(error);
  }
};

// @desc    Forgot Password
// @route   POST /api/auth/forgot-password
// @access  Public
export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ success: false, message: 'No user with that email exists' });
    }

    // Generate crypto token
    const resetToken = crypto.randomBytes(20).toString('hex');
    // Hash token and set to resetPasswordToken field
    user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    // Set expire
    user.resetPasswordExpire = Date.now() + 10 * 60 * 1000; // 10 mins
    await user.save();

    // Create reset URL
    const resetUrl = `${req.protocol}://${req.get('host')}/reset-password/${resetToken}`;
    // For local frontend routing redirection link (if dev)
    const clientResetUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password/${resetToken}`;

    const message = `You requested a password reset. Please click on the link below to reset your password:\n\n${clientResetUrl}\n\nThis link expires in 10 minutes.`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <h2 style="color: #7c3aed; text-align: center;">Password Reset Request</h2>
        <p>You are receiving this email because you (or someone else) requested a password reset for your account.</p>
        <p>Please click the button below to reset your password:</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${clientResetUrl}" style="background-color: #7c3aed; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">Reset Password</a>
        </div>
        <p style="font-size: 12px; color: #71717a;">If you did not request this, please ignore this email. Your password will remain unchanged.</p>
      </div>
    `;

    try {
      await sendEmail({
        email: user.email,
        subject: 'SkillSphere Password Reset',
        message,
        html,
      });
      res.status(200).json({ success: true, message: 'Password reset link sent to email' });
    } catch (err) {
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save();
      return res.status(500).json({ success: false, message: 'Email could not be sent' });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Reset Password
// @route   POST /api/auth/reset-password/:token
// @access  Public
export const resetPassword = async (req, res, next) => {
  try {
    // Hash token sent in params
    const resetPasswordToken = crypto
      .createHash('sha256')
      .update(req.params.token)
      .digest('hex');

    const user = await User.findOne({
      resetPasswordToken,
      resetPasswordExpire: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired token' });
    }

    // Set new password
    user.password = req.body.password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    sendTokenResponse(user, 200, res);
  } catch (error) {
    next(error);
  }
};

// @desc    Log out user / Clear cookie
// @route   GET /api/auth/logout
// @access  Private
export const logout = (req, res) => {
  res.cookie('token', 'none', {
    expires: new Date(Date.now() + 10 * 1000),
    httpOnly: true,
  });
  res.status(200).json({ success: true, message: 'Logged out successfully' });
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    res.status(200).json({ success: true, user });
  } catch (error) {
    next(error);
  }
};
