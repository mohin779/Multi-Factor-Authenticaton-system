const express = require('express');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');

const User = require('../models/User');
const SystemLog = require('../models/SystemLog');
const faceRecognitionService = require('../utils/faceRecognition');
const emailService = require('../utils/emailService');
const { 
  authenticate, 
  generateDeviceFingerprint, 
  sensitiveOperationLimit 
} = require('../middleware/auth');

const router = express.Router();

// JWT Secret with fallback for development
const JWT_SECRET = process.env.JWT_SECRET || 'default_jwt_secret_change_in_production_123456789';
const JWT_EXPIRE = process.env.JWT_EXPIRE || '7d';

// Validation middleware
const registerValidation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters')
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage('Name can only contain letters and spaces'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number')
];

const loginValidation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
];

// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
router.post('/register', registerValidation, async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { name, email, password } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User already exists with this email'
      });
    }

    // Create new user
    const user = new User({
      name,
      email,
      password
    });

    await user.save();

    // Log registration
    await SystemLog.logAction({
      userId: user._id,
      action: 'user_registration',
      details: {
        name,
        email
      },
      severity: 'info',
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    // Generate and send OTP for email verification
    const otpData = emailService.generateSecureOTP();
    user.otpSecret = otpData.hash;
    user.otpExpires = otpData.expires;
    user.otpAttempts = 0;
    await user.save();

    // Send OTP to user's email
    try {
      await emailService.sendOTP(email, otpData.otp, name);
    } catch (emailError) {
      console.error('Failed to send OTP email:', emailError);
      return res.status(500).json({
        success: false,
        message: 'Failed to send OTP. Please try again.'
      });
    }

    // Log OTP sent
    await SystemLog.logAction({
      userId: user._id,
      action: 'otp_sent',
      details: {
        email,
        purpose: 'registration_verification'
      },
      severity: 'info',
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.status(201).json({
      success: true,
      message: 'Registration successful. OTP sent to your email.',
      step: 'otp_verification',
      userId: user._id
    });

  } catch (error) {
    console.error('Registration error:', error.message, error.stack);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error during registration'
    });
  }
});

// @route   POST /api/auth/login
// @desc    Login user (step 1 - password verification)
// @access  Public
router.post('/login', [generateDeviceFingerprint, loginValidation], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { email, password } = req.body;

    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Check if account is locked
    if (user.isLocked) {
      return res.status(401).json({
        success: false,
        message: 'Account is temporarily locked due to multiple failed login attempts'
      });
    }

    // Check if account is blocked
    if (user.isBlocked) {
      return res.status(401).json({
        success: false,
        message: 'Account is blocked. Contact administrator.'
      });
    }

    // Verify password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      // Record failed login attempt
      user.recordLoginAttempt(false, {
        failureReason: 'invalid_password',
        deviceFingerprint: req.deviceFingerprint,
        ip: req.ip,
        userAgent: req.get('User-Agent')
      });
      await user.save();

      // Log failed login
      await SystemLog.logAction({
        userId: user._id,
        action: 'login_failure',
        details: {
          reason: 'invalid_password',
          email
        },
        severity: 'warning',
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        deviceFingerprint: req.deviceFingerprint
      });

      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Generate and send OTP for email verification (mandatory)
    const otpData = emailService.generateSecureOTP();
    user.otpSecret = otpData.hash;
    user.otpExpires = otpData.expires;
    user.otpAttempts = 0;
    await user.save();

    // Send OTP to user's email
    try {
      await emailService.sendOTP(user.email, otpData.otp, user.name);
    } catch (emailError) {
      console.error('Failed to send OTP email:', emailError);
      return res.status(500).json({
        success: false,
        message: 'Failed to send OTP. Please try again.'
      });
    }

    // Log OTP sent
    await SystemLog.logAction({
      userId: user._id,
      action: 'otp_sent',
      details: {
        email: user.email,
        purpose: 'login_verification'
      },
      severity: 'info',
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      deviceFingerprint: req.deviceFingerprint
    });

    res.json({
      success: true,
      message: 'Password verified. OTP sent to your email.',
      step: 'otp_verification',
      userId: user._id,
      faceTrainingComplete: user.faceTrainingComplete
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during login'
    });
  }
});

// New face training endpoint accepts embeddings
router.post('/train-face', async (req, res) => {
  try {
    const { userId, embedding, confidence = 0, antiSpoofingScore, quality } = req.body;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'User ID is required'
      });
    }

    if (!Array.isArray(embedding) || embedding.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Face embedding is required'
      });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    user.addFaceEmbedding(embedding, parseFloat(confidence) || 0);
    await user.save();

    await SystemLog.logAction({
      userId: user._id,
      action: 'face_training',
      details: {
        embeddingCount: user.faceEmbeddings.length,
        trainingComplete: user.faceTrainingComplete,
        antiSpoofingScore: antiSpoofingScore ?? null,
        quality: quality ?? null
      },
      severity: 'info',
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({
      success: true,
      message: 'Face embedding stored',
      embeddingCount: user.faceEmbeddings.length,
      trainingComplete: user.faceTrainingComplete
    });
  } catch (error) {
    console.error('Face training error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error during face training'
    });
  }
});

router.post('/verify-face', generateDeviceFingerprint, async (req, res) => {
  try {
    const {
      userId,
      embedding,
      antiSpoofingScore = 1,
      deviceInfo = {}
    } = req.body;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'User ID is required'
      });
    }

    if (!Array.isArray(embedding) || embedding.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Face embedding is required'
      });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    if (!user.faceTrainingComplete) {
      return res.status(400).json({
        success: false,
        message: 'Face training not complete'
      });
    }

    if (antiSpoofingScore < 0.3) {
      user.recordLoginAttempt(false, {
        failureReason: 'anti_spoofing_failed',
        deviceFingerprint: req.deviceFingerprint,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        antiSpoofingScore
      });
      await user.save();

      await SystemLog.logAction({
        userId: user._id,
        action: 'anti_spoofing_check',
        details: {
          result: 'failed',
          antiSpoofingScore
        },
        severity: 'warning',
        ip: req.ip,
        userAgent: req.get('User-Agent')
      });

      return res.status(401).json({
        success: false,
        message: 'Anti-spoofing verification failed',
        antiSpoofingScore
      });
    }

    const storedEmbedding = user.getAverageFaceEmbedding();
    if (!storedEmbedding) {
      return res.status(400).json({
        success: false,
        message: 'No stored face data'
      });
    }

    // Strict face matching - distance must be < 0.5
    const comparison = faceRecognitionService.compareEmbeddings(embedding, storedEmbedding);

    if (!comparison.isMatch) {
      user.recordLoginAttempt(false, {
        failureReason: 'face_mismatch',
        deviceFingerprint: req.deviceFingerprint,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        faceMatchScore: comparison.similarity,
        antiSpoofingScore
      });
      await user.save();

      await SystemLog.logAction({
        userId: user._id,
        action: 'face_verification',
        details: {
          result: 'failed',
          similarity: comparison.similarity,
          threshold
        },
        severity: 'warning',
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        metadata: {
          faceMatchScore: comparison.similarity,
          antiSpoofingScore
        }
      });

      return res.status(401).json({
        success: false,
        message: 'Face not matched. Please try again.',
        similarity: comparison.similarity
      });
    }

    // Face verified - complete login
    const token = jwt.sign(
      { userId: user._id },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRE }
    );

    // Add device as trusted
    user.addTrustedDevice(req.deviceFingerprint, req.deviceInfo);

    // Record successful login
    user.recordLoginAttempt(true, {
      deviceFingerprint: req.deviceFingerprint,
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    user.lastLogin = new Date();
    await user.save();

    // Log successful login
    await SystemLog.logAction({
      userId: user._id,
      action: 'login_success',
      details: {
        method: 'full_mfa',
        faceVerified: true
      },
      severity: 'info',
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      deviceFingerprint: req.deviceFingerprint
    });

    res.json({
      success: true,
      message: 'Face verified. Login successful.',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Face verification error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error during face verification'
    });
  }
});

// @route   POST /api/auth/verify-otp
// @desc    Verify OTP for login (step 3)
// @access  Public (but requires userId from previous steps)
router.post('/verify-otp', [generateDeviceFingerprint, sensitiveOperationLimit], async (req, res) => {
  try {
    const { userId, otp } = req.body;

    if (!userId || !otp) {
      return res.status(400).json({
        success: false,
        message: 'User ID and OTP are required'
      });
    }

    // Find user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Check if OTP exists and is not expired
    if (!user.otpSecret || !user.otpExpires || user.otpExpires < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'OTP expired or not found. Please request a new one.'
      });
    }

    // Check OTP attempts
    if (user.otpAttempts >= 3) {
      return res.status(429).json({
        success: false,
        message: 'Too many OTP attempts. Please request a new OTP.'
      });
    }

    // Verify OTP
    const isOTPValid = emailService.verifyOTP(otp, user.otpSecret);
    
    if (!isOTPValid) {
      user.otpAttempts += 1;
      await user.save();

      return res.status(401).json({
        success: false,
        message: 'Invalid OTP',
        attemptsRemaining: 3 - user.otpAttempts
      });
    }

    // OTP is valid - proceed to face verification/training
    // Clear OTP data
    user.otpSecret = undefined;
    user.otpExpires = undefined;
    user.otpAttempts = 0;
    await user.save();

    // Log OTP verification
    await SystemLog.logAction({
      userId: user._id,
      action: 'otp_verified',
      details: {
        purpose: req.body.purpose || 'authentication'
      },
      severity: 'info',
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      deviceFingerprint: req.deviceFingerprint
    });

    // Check if face training is required (for new registrations)
    if (!user.faceTrainingComplete) {
      return res.json({
        success: true,
        message: 'OTP verified. Face training required.',
        step: 'face_training_required',
        userId: user._id
      });
    }

    // Proceed to face verification
    res.json({
      success: true,
      message: 'OTP verified. Proceed to face verification.',
      step: 'face_verification',
      userId: user._id
    });

  } catch (error) {
    console.error('OTP verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during OTP verification'
    });
  }
});

// @route   POST /api/auth/resend-otp
// @desc    Resend OTP
// @access  Public (but requires userId)
router.post('/resend-otp', sensitiveOperationLimit, async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'User ID is required'
      });
    }

    // Find user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Generate new OTP
    const otpData = emailService.generateSecureOTP();
    user.otpSecret = otpData.hash;
    user.otpExpires = otpData.expires;
    user.otpAttempts = 0;
    await user.save();

    // Send OTP email
    await emailService.sendOTP(user.email, otpData.otp, user.name);

    // Log OTP resent
    await SystemLog.logAction({
      userId: user._id,
      action: 'otp_sent',
      details: {
        email: user.email,
        resent: true
      },
      severity: 'info',
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({
      success: true,
      message: 'OTP sent successfully'
    });

  } catch (error) {
    console.error('Resend OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while sending OTP'
    });
  }
});

// @route   POST /api/auth/forgot-password
// @desc    User requests password reset (not automatic, not token-based)
// @access  Public
router.post('/forgot-password', [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      // Do not reveal user existence
      return res.json({
        success: true,
        message: 'If this email is registered, the admin will be notified.'
      });
    }

    // Log request
    await SystemLog.logAction({
      userId: user._id,
      action: 'password_reset_requested',
      details: {
        email: user.email
      },
      severity: 'info',
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    // Notify admin
    try {
      await emailService.sendPasswordResetRequestToAdmin(user);
    } catch (emailError) {
      console.error('Failed to notify admin for password reset:', emailError);
    }

    res.json({
      success: true,
      message: 'Password reset request sent to administrator.'
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during password reset request'
    });
  }
});

// @route   POST /api/auth/logout
// @desc    Logout user
// @access  Private
router.post('/logout', authenticate, async (req, res) => {
  try {
    // In a more sophisticated system, you might want to blacklist the token
    // For now, we'll just log the logout action
    
    await SystemLog.logAction({
      userId: req.user._id,
      action: 'logout',
      details: {
        method: 'manual'
      },
      severity: 'info',
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({
      success: true,
      message: 'Logged out successfully'
    });

  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during logout'
    });
  }
});

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
router.get('/me', authenticate, async (req, res) => {
  try {
    res.json({
      success: true,
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
        isActive: req.user.isActive,
        faceTrainingComplete: req.user.faceTrainingComplete,
        trustedDevicesCount: req.user.trustedDevices.length,
        lastLogin: req.user.lastLogin,
        createdAt: req.user.createdAt
      }
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching user data'
    });
  }
});

module.exports = router;
