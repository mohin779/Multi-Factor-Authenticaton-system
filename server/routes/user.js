const express = require('express');
const { body, validationResult } = require('express-validator');
const multer = require('multer');
const path = require('path');

const User = require('../models/User');
const SystemLog = require('../models/SystemLog');
const faceRecognitionService = require('../utils/faceRecognition');
const { authenticate, sensitiveOperationLimit } = require('../middleware/auth');

const router = express.Router();

// Apply authentication middleware to all routes
router.use(authenticate);

// Configure multer for face image uploads
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only JPEG, JPG, and PNG images are allowed'));
    }
  }
});

// @route   GET /api/user/profile
// @desc    Get user profile
// @access  Private
router.get('/profile', async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password -otpSecret');
    
    res.json({
      success: true,
      data: {
        user: {
          ...user.toObject(),
          isLocked: user.isLocked,
          trustedDevicesCount: user.trustedDevices.length,
          faceEmbeddingsCount: user.faceEmbeddings.length,
          recentLoginAttempts: user.loginAttempts.slice(-10)
        }
      }
    });

  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching profile'
    });
  }
});

// @route   PUT /api/user/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters')
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage('Name can only contain letters and spaces'),
  body('email')
    .optional()
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email')
], async (req, res) => {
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

    const { name, email } = req.body;
    const user = await User.findById(req.user._id);

    // Check if email is being changed and if it already exists
    if (email && email !== user.email) {
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'Email already exists'
        });
      }
    }

    // Update fields
    if (name) user.name = name;
    if (email) user.email = email;

    await user.save();

    // Log profile update
    await SystemLog.logAction({
      userId: user._id,
      action: 'profile_updated',
      details: {
        updatedFields: {
          name: name ? 'updated' : 'unchanged',
          email: email ? 'updated' : 'unchanged'
        }
      },
      severity: 'info',
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating profile'
    });
  }
});

// @route   PUT /api/user/password
// @desc    Change user password
// @access  Private
router.put('/password', [
  sensitiveOperationLimit,
  body('currentPassword')
    .notEmpty()
    .withMessage('Current password is required'),
  body('newPassword')
    .isLength({ min: 6 })
    .withMessage('New password must be at least 6 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('New password must contain at least one uppercase letter, one lowercase letter, and one number')
], async (req, res) => {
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

    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id);

    // Verify current password
    const isCurrentPasswordValid = await user.comparePassword(currentPassword);
    if (!isCurrentPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    // Update password
    user.password = newPassword;
    await user.save();

    // Log password change
    await SystemLog.logAction({
      userId: user._id,
      action: 'password_changed',
      details: {
        method: 'user_initiated'
      },
      severity: 'info',
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({
      success: true,
      message: 'Password changed successfully'
    });

  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while changing password'
    });
  }
});

// @route   GET /api/user/activity
// @desc    Get user activity history
// @access  Private
router.get('/activity', async (req, res) => {
  try {
    const { page = 1, limit = 20, action = 'all' } = req.query;

    // Build query
    let query = { userId: req.user._id };
    if (action !== 'all') {
      query.action = action;
    }

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Get activity logs
    const activities = await SystemLog.find(query)
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .select('action details timestamp severity metadata');

    // Get total count for pagination
    const totalActivities = await SystemLog.countDocuments(query);
    const totalPages = Math.ceil(totalActivities / parseInt(limit));

    res.json({
      success: true,
      data: {
        activities,
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalActivities,
          hasNext: parseInt(page) < totalPages,
          hasPrev: parseInt(page) > 1
        }
      }
    });

  } catch (error) {
    console.error('Get activity error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching activity'
    });
  }
});

// @route   GET /api/user/trusted-devices
// @desc    Get user's trusted devices
// @access  Private
router.get('/trusted-devices', async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('trustedDevices');
    
    res.json({
      success: true,
      data: {
        trustedDevices: user.trustedDevices.map(device => ({
          id: device._id,
          deviceFingerprint: device.deviceFingerprint,
          deviceInfo: device.deviceInfo,
          addedAt: device.addedAt,
          lastUsed: device.lastUsed
        }))
      }
    });

  } catch (error) {
    console.error('Get trusted devices error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching trusted devices'
    });
  }
});

// @route   DELETE /api/user/trusted-devices/:deviceId
// @desc    Remove a trusted device
// @access  Private
router.delete('/trusted-devices/:deviceId', sensitiveOperationLimit, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    // Find and remove the device
    const deviceIndex = user.trustedDevices.findIndex(
      device => device._id.toString() === req.params.deviceId
    );

    if (deviceIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Trusted device not found'
      });
    }

    const removedDevice = user.trustedDevices[deviceIndex];
    user.trustedDevices.splice(deviceIndex, 1);
    await user.save();

    // Log device removal
    await SystemLog.logAction({
      userId: user._id,
      action: 'device_removed',
      details: {
        deviceFingerprint: removedDevice.deviceFingerprint,
        deviceInfo: removedDevice.deviceInfo,
        removedAt: new Date()
      },
      severity: 'info',
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({
      success: true,
      message: 'Trusted device removed successfully'
    });

  } catch (error) {
    console.error('Remove trusted device error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while removing trusted device'
    });
  }
});

// @route   POST /api/user/update-face
// @desc    Add more face training images
// @access  Private
router.post('/update-face', upload.single('faceImage'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Face image is required'
      });
    }

    const user = await User.findById(req.user._id);

    // Extract face embedding
    const faceData = await faceRecognitionService.extractFaceEmbedding(req.file.buffer);
    
    // Validate face quality
    const qualityCheck = faceRecognitionService.validateFaceQuality(faceData);
    if (!qualityCheck.isValid) {
      return res.status(400).json({
        success: false,
        message: 'Face image quality is not sufficient',
        issues: qualityCheck.issues
      });
    }

    // If user already has face embeddings, verify this is the same person
    if (user.faceEmbeddings.length > 0) {
      const averageEmbedding = user.getAverageFaceEmbedding();
      const comparison = faceRecognitionService.compareFaceEmbeddings(
        faceData.embedding,
        averageEmbedding,
        0.5 // Lower threshold for training
      );

      if (!comparison.isMatch) {
        return res.status(400).json({
          success: false,
          message: 'Face does not match existing training data',
          similarity: comparison.similarity
        });
      }
    }

    // Add face embedding to user
    user.addFaceEmbedding(faceData.embedding, faceData.confidence);
    await user.save();

    // Log face training update
    await SystemLog.logAction({
      userId: user._id,
      action: 'face_training',
      details: {
        embeddingCount: user.faceEmbeddings.length,
        confidence: faceData.confidence,
        trainingComplete: user.faceTrainingComplete,
        update: true
      },
      severity: 'info',
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      metadata: {
        faceMatchScore: faceData.confidence
      }
    });

    res.json({
      success: true,
      message: 'Face training updated successfully',
      embeddingCount: user.faceEmbeddings.length,
      trainingComplete: user.faceTrainingComplete,
      quality: qualityCheck.quality
    });

  } catch (error) {
    console.error('Update face training error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error during face training update'
    });
  }
});

// @route   DELETE /api/user/face-data
// @desc    Reset face training data
// @access  Private
router.delete('/face-data', sensitiveOperationLimit, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    // Clear face training data
    user.faceEmbeddings = [];
    user.faceTrainingComplete = false;
    await user.save();

    // Log face data reset
    await SystemLog.logAction({
      userId: user._id,
      action: 'face_training',
      details: {
        action: 'reset',
        previousEmbeddingCount: user.faceEmbeddings.length
      },
      severity: 'warning',
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({
      success: true,
      message: 'Face training data reset successfully'
    });

  } catch (error) {
    console.error('Reset face data error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while resetting face data'
    });
  }
});

// @route   GET /api/user/security-summary
// @desc    Get user security summary
// @access  Private
router.get('/security-summary', async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password -otpSecret');

    // Get recent security events
    const recentSecurityEvents = await SystemLog.find({
      userId: user._id,
      action: { 
        $in: ['login_success', 'login_failure', 'face_verification', 'anti_spoofing_check', 'device_added'] 
      }
    })
    .sort({ timestamp: -1 })
    .limit(10)
    .select('action details timestamp severity metadata');

    // Calculate security score
    let securityScore = 0;
    
    // Face training complete (+30 points)
    if (user.faceTrainingComplete) securityScore += 30;
    
    // Has trusted devices (+20 points)
    if (user.trustedDevices.length > 0) securityScore += 20;
    
    // Strong password (assumed if account exists) (+20 points)
    securityScore += 20;
    
    // Recent successful logins (+15 points)
    const recentSuccessfulLogins = user.loginAttempts.filter(
      attempt => attempt.success && 
      attempt.timestamp > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    ).length;
    if (recentSuccessfulLogins > 0) securityScore += 15;
    
    // No recent failed attempts (+15 points)
    const recentFailedAttempts = user.loginAttempts.filter(
      attempt => !attempt.success && 
      attempt.timestamp > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    ).length;
    if (recentFailedAttempts === 0) securityScore += 15;

    // Security recommendations
    const recommendations = [];
    
    if (!user.faceTrainingComplete) {
      recommendations.push({
        type: 'face_training',
        message: 'Complete face training for enhanced security',
        priority: 'high'
      });
    }
    
    if (user.trustedDevices.length === 0) {
      recommendations.push({
        type: 'trusted_devices',
        message: 'Add trusted devices to streamline future logins',
        priority: 'medium'
      });
    }
    
    if (recentFailedAttempts > 0) {
      recommendations.push({
        type: 'security_review',
        message: 'Review recent failed login attempts',
        priority: 'high'
      });
    }

    res.json({
      success: true,
      data: {
        securityScore: Math.min(100, securityScore),
        securityLevel: securityScore >= 80 ? 'high' : securityScore >= 60 ? 'medium' : 'low',
        faceTrainingComplete: user.faceTrainingComplete,
        faceEmbeddingsCount: user.faceEmbeddings.length,
        trustedDevicesCount: user.trustedDevices.length,
        recentFailedAttempts,
        recentSuccessfulLogins,
        lastLogin: user.lastLogin,
        accountAge: Math.floor((Date.now() - user.createdAt.getTime()) / (1000 * 60 * 60 * 24)),
        recentSecurityEvents,
        recommendations
      }
    });

  } catch (error) {
    console.error('Get security summary error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching security summary'
    });
  }
});

module.exports = router;
