import crypto from 'node:crypto';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createToken } from '../utils/token.js';
import {
  registrationDefaults,
  validateForgotPassword,
  validateLogin,
  validateRegistration,
  validateResetPassword
} from '../validators/authValidator.js';
import { sendPasswordResetEmail } from '../services/trainingNotificationService.js';

function userResponse(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    department: user.department,
    designation: user.designation,
    seniority: user.seniority,
    isActive: user.isActive,
    points: user.points || 0,
    level: user.level || 'Rookie',
    streak: user.streak || { current: 0, highest: 0, lastCompletedDate: null },
    isSecurityChampion: user.isSecurityChampion || false,
    badges: user.badges,
    trainingProgress: user.trainingProgress || [],
    isSimulationParticipant: user.isSimulationParticipant,
    lastLoginAt: user.lastLoginAt
  };
}

export const register = asyncHandler(async (request, response) => {
  const { name, email, password, role } = validateRegistration(request.body);
  const existingUser = await User.findOne({ email });

  if (existingUser) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const user = await User.create({
    name,
    email,
    password,
    role,
    ...registrationDefaults(role)
  });
  const token = createToken(user._id);

  response.status(201).json({ success: true, token, user: userResponse(user) });
});

export const login = asyncHandler(async (request, response) => {
  const { email, password } = validateLogin(request.body);
  const user = await User.findOne({ email }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!user.isActive) {
    throw new AppError('This account has been deactivated.', 403);
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  const token = createToken(user._id);
  response.status(200).json({ success: true, token, user: userResponse(user) });
});

export const getCurrentUser = asyncHandler(async (request, response) => {
  response.status(200).json({ success: true, user: userResponse(request.user) });
});

export const forgotPassword = asyncHandler(async (request, response) => {
  const { email } = validateForgotPassword(request.body);
  const user = await User.findOne({ email, isActive: true });

  if (!user) {
    return response.status(200).json({
      success: true,
      message: 'If an active account exists with this email, password reset instructions have been generated.'
    });
  }

  const rawToken = crypto.randomBytes(24).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  const emailResult = await sendPasswordResetEmail(user, rawToken);
  const payload = {
    success: true,
    emailSent: emailResult.sent > 0,
    message: emailResult.sent > 0
      ? 'Password reset instructions have been sent to your email address.'
      : 'Password reset token generated. SMTP email is not configured on this server, so use the reset token below.'
  };

  if (emailResult.sent === 0 && process.env.NODE_ENV !== 'production') {
    payload.resetToken = rawToken;
  }

  return response.status(200).json(payload);
});

export const resetPassword = asyncHandler(async (request, response) => {
  const { token, password } = validateResetPassword(request.body);
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
    isActive: true
  }).select('+password +resetPasswordToken +resetPasswordExpires');

  if (!user) {
    throw new AppError('Invalid or expired password reset token.', 400);
  }

  user.password = password;
  user.resetPasswordToken = null;
  user.resetPasswordExpires = null;
  await user.save();

  response.status(200).json({
    success: true,
    message: 'Password has been reset successfully. You can now sign in with your new password.'
  });
});
