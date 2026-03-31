const express = require('express');
const { body, validationResult } = require('express-validator');

const User = require('../models/User');
const SystemLog = require('../models/SystemLog');
const emailService = require('../utils/emailService');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Apply authentication and admin middleware to all routes
router.use(authenticate);
router.use(requireAdmin);

// @route   GET /api/admin/users
// @desc    Get all users with pagination and filtering
// @access  Admin only
router.get('/users', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search = '',
      status = 'all',
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Build query
    let query = {};

    // Search filter
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    // Status filter
    if (status !== 'all') {
      switch (status) {
        case 'active':
          query.isActive = true;
          query.isBlocked = false;
          break;
        case 'blocked':
          query.isBlocked = true;
          break;
        case 'inactive':
          query.isActive = false;
          break;
      }
    }

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Get users with pagination
    const users = await User.find(query)
      .select('-password -otpSecret')
      .sort({ [sortBy]: sortOrder === 'desc' ? -1 : 1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Get total count for pagination
    const totalUsers = await User.countDocuments(query);
    const totalPages = Math.ceil(totalUsers / parseInt(limit));

    // Add computed fields
    const usersWithStats = users.map(user => ({
      ...user.toObject(),
      isLocked: user.isLocked,
      trustedDevicesCount: user.trustedDevices.length,
      loginAttempts: user.loginAttempts || [],
      faceEmbeddingsCount: user.faceEmbeddings.length,
      totalLogins: user.loginAttempts?.filter(a => a.success).length || 0,
      failedLogins: user.loginAttempts?.filter(a => !a.success).length || 0
    }));

    res.json({
      success: true,
      data: {
        users: usersWithStats,
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalUsers,
          hasNext: parseInt(page) < totalPages,
          hasPrev: parseInt(page) > 1
        }
      }
    });

  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching users'
    });
  }
});

// @route   GET /api/admin/users/:id
// @desc    Get user details by ID
// @access  Admin only
router.get('/users/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password -otpSecret');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Get user's recent activity
    const recentActivity = await SystemLog.getUserActivity(user._id, 20);

    res.json({
      success: true,
      data: {
        user: {
          ...user.toObject(),
          isLocked: user.isLocked,
          trustedDevicesCount: user.trustedDevices.length,
          faceEmbeddingsCount: user.faceEmbeddings.length
        },
        recentActivity
      }
    });

  } catch (error) {
    console.error('Get user details error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching user details'
    });
  }
});

// @route   PUT /api/admin/users/:id/block
// @desc    Block/unblock a user
// @access  Admin only
router.put('/users/:id/block', [
  body('blocked').isBoolean().withMessage('Blocked status must be a boolean'),
  body('reason').optional().isString().withMessage('Reason must be a string')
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

    const { blocked, reason } = req.body;
    
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Prevent admin from blocking themselves
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Cannot block yourself'
      });
    }

    // Update user status
    user.isBlocked = blocked;
    await user.save();

    // Log admin action
    await SystemLog.logAction({
      userId: req.user._id,
      action: 'admin_action',
      details: {
        action: blocked ? 'block_user' : 'unblock_user',
        targetUserId: user._id,
        targetUserEmail: user.email,
        reason: reason || 'No reason provided'
      },
      severity: 'info',
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    // Log action for the target user
    await SystemLog.logAction({
      userId: user._id,
      action: blocked ? 'account_locked' : 'account_unlocked',
      details: {
        by: 'admin',
        adminId: req.user._id,
        reason: reason || 'No reason provided'
      },
      severity: blocked ? 'warning' : 'info',
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({
      success: true,
      message: `User ${blocked ? 'blocked' : 'unblocked'} successfully`,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        isBlocked: user.isBlocked
      }
    });

  } catch (error) {
    console.error('Block user error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating user status'
    });
  }
});

// @route   PUT /api/admin/users/:id/activate
// @desc    Activate/deactivate a user
// @access  Admin only
router.put('/users/:id/activate', [
  body('active').isBoolean().withMessage('Active status must be a boolean'),
  body('reason').optional().isString().withMessage('Reason must be a string')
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

    const { active, reason } = req.body;
    
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Prevent admin from deactivating themselves
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Cannot deactivate yourself'
      });
    }

    // Update user status
    user.isActive = active;
    await user.save();

    // Log admin action
    await SystemLog.logAction({
      userId: req.user._id,
      action: 'admin_action',
      details: {
        action: active ? 'activate_user' : 'deactivate_user',
        targetUserId: user._id,
        targetUserEmail: user.email,
        reason: reason || 'No reason provided'
      },
      severity: 'info',
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({
      success: true,
      message: `User ${active ? 'activated' : 'deactivated'} successfully`,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        isActive: user.isActive
      }
    });

  } catch (error) {
    console.error('Activate user error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating user status'
    });
  }
});

// @route   POST /api/admin/users
// @desc    Create a new user (admin only)
// @access  Admin only
router.post('/users', [
  body('name').trim().isLength({ min: 2, max: 50 }).withMessage('Name must be 2-50 characters'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('role').optional().isIn(['user', 'admin']).withMessage('Role must be user or admin')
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

    const { name, email, password, role = 'user' } = req.body;

    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User already exists with this email'
      });
    }

    // Create user
    const user = new User({
      name,
      email,
      password,
      role
    });

    await user.save();

    // Log admin action
    await SystemLog.logAction({
      userId: req.user._id,
      action: 'admin_action',
      details: {
        action: 'create_user',
        targetUserId: user._id,
        targetUserEmail: user.email,
        targetUserRole: role
      },
      severity: 'info',
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating user'
    });
  }
});

// @route   DELETE /api/admin/users/:id
// @desc    Delete a user (permanent delete)
// @access  Admin only
router.delete('/users/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Prevent admin from deleting themselves
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete yourself'
      });
    }

    // Prevent deleting other admins
    if (user.role === 'admin') {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete admin users'
      });
    }

    const userEmail = user.email;
    const userName = user.name;

    // Permanently delete the user
    await User.findByIdAndDelete(req.params.id);

    // Also delete their logs (optional - keep for audit)
    // await SystemLog.deleteMany({ userId: req.params.id });

    // Log admin action
    await SystemLog.logAction({
      userId: req.user._id,
      action: 'admin_action',
      details: {
        action: 'delete_user',
        targetUserEmail: userEmail,
        targetUserName: userName
      },
      severity: 'warning',
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({
      success: true,
      message: 'User deleted permanently'
    });

  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting user'
    });
  }
});

// @route   PUT /api/admin/users/:id/password
// @desc    Admin reset/update user password
// @access  Admin only
router.put('/users/:id/password', [
  body('newPassword')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters')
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

    const { newPassword } = req.body;

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Prevent admin from changing their own password here (use user profile flow)
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Use your profile settings to change your own password'
      });
    }

    user.password = newPassword;
    await user.save();

    // Log admin action
    await SystemLog.logAction({
      userId: req.user._id,
      action: 'admin_action',
      details: {
        action: 'reset_password',
        targetUserId: user._id,
        targetUserEmail: user.email
      },
      severity: 'info',
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    // Notify user via email with the new password
    try {
      await emailService.sendNewPasswordToUser(user, newPassword);
    } catch (emailError) {
      console.error('Failed to send new password email to user:', emailError);
    }

    res.json({
      success: true,
      message: 'User password updated successfully'
    });
  } catch (error) {
    console.error('Admin reset password error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating user password'
    });
  }
});

// @route   GET /api/admin/login-activity
// @desc    Get all login activity across all users
// @access  Admin only
router.get('/login-activity', async (req, res) => {
  try {
    const { page = 1, limit = 50, status = 'all' } = req.query;

    let query = {
      action: { $in: ['login_success', 'login_failure'] }
    };

    if (status === 'success') {
      query.action = 'login_success';
    } else if (status === 'failed') {
      query.action = 'login_failure';
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const activities = await SystemLog.find(query)
      .populate('userId', 'name email')
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await SystemLog.countDocuments(query);

    res.json({
      success: true,
      data: {
        activities,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(total / parseInt(limit)),
          total
        }
      }
    });

  } catch (error) {
    console.error('Get login activity error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching login activity'
    });
  }
});

// @route   GET /api/admin/password-requests
// @desc    Get password reset requests (from logs)
// @access  Admin only
router.get('/password-requests', async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const query = { action: 'password_reset_requested' };

    const logs = await SystemLog.find(query)
      .populate('userId', 'name email isActive isBlocked createdAt lastLogin')
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await SystemLog.countDocuments(query);

    res.json({
      success: true,
      data: {
        requests: logs,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(total / parseInt(limit)),
          total
        }
      }
    });
  } catch (error) {
    console.error('Get password requests error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching password reset requests'
    });
  }
});

// @route   GET /api/admin/logs
// @desc    Get system logs with filtering
// @access  Admin only
router.get('/logs', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 50,
      action = 'all',
      severity = 'all',
      userId = '',
      startDate = '',
      endDate = ''
    } = req.query;

    // Build query
    let query = {};

    // Action filter
    if (action !== 'all') {
      query.action = action;
    }

    // Severity filter
    if (severity !== 'all') {
      query.severity = severity;
    }

    // User filter
    if (userId) {
      query.userId = userId;
    }

    // Date range filter
    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) {
        query.timestamp.$gte = new Date(startDate);
      }
      if (endDate) {
        query.timestamp.$lte = new Date(endDate);
      }
    }

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Get logs with pagination
    const logs = await SystemLog.find(query)
      .populate('userId', 'name email')
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Get total count for pagination
    const totalLogs = await SystemLog.countDocuments(query);
    const totalPages = Math.ceil(totalLogs / parseInt(limit));

    res.json({
      success: true,
      data: {
        logs,
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalLogs,
          hasNext: parseInt(page) < totalPages,
          hasPrev: parseInt(page) > 1
        }
      }
    });

  } catch (error) {
    console.error('Get logs error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching logs'
    });
  }
});

// @route   GET /api/admin/stats
// @desc    Get system statistics
// @access  Admin only
router.get('/stats', async (req, res) => {
  try {
    const { timeframe = 24 } = req.query; // hours

    // Get basic user stats
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ isActive: true, isBlocked: false });
    const blockedUsers = await User.countDocuments({ isBlocked: true });
    const usersWithFaceTraining = await User.countDocuments({ faceTrainingComplete: true });

    // Get system activity stats
    const systemStats = await SystemLog.getSystemStats(parseInt(timeframe));
    
    // Get failed login attempts
    const failedLogins = await SystemLog.getFailedLogins(parseInt(timeframe));
    
    // Get suspicious activities
    const suspiciousActivities = await SystemLog.getSuspiciousActivities(parseInt(timeframe));

    // Calculate login success rate
    const totalLogins = systemStats.find(stat => 
      stat._id === 'login_success' || stat._id === 'login_failure'
    );
    const successfulLogins = systemStats.find(stat => stat._id === 'login_success')?.count || 0;
    const failedLoginCount = systemStats.find(stat => stat._id === 'login_failure')?.count || 0;
    const loginSuccessRate = totalLogins ? 
      ((successfulLogins / (successfulLogins + failedLoginCount)) * 100).toFixed(2) : 0;

    // Get recent registrations
    const recentRegistrations = await User.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select('name email createdAt');

    res.json({
      success: true,
      data: {
        userStats: {
          total: totalUsers,
          active: activeUsers,
          blocked: blockedUsers,
          withFaceTraining: usersWithFaceTraining,
          faceTrainingRate: totalUsers > 0 ? 
            ((usersWithFaceTraining / totalUsers) * 100).toFixed(2) : 0
        },
        securityStats: {
          loginSuccessRate: parseFloat(loginSuccessRate),
          failedLoginsCount: failedLoginCount,
          suspiciousActivitiesCount: suspiciousActivities.length,
          antiSpoofingBlocks: systemStats.find(stat => 
            stat._id === 'anti_spoofing_check')?.count || 0
        },
        systemActivity: systemStats,
        recentFailedLogins: failedLogins.slice(0, 10),
        suspiciousActivities: suspiciousActivities.slice(0, 10),
        recentRegistrations,
        timeframe: parseInt(timeframe)
      }
    });

  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching statistics'
    });
  }
});

// @route   GET /api/admin/dashboard
// @desc    Get dashboard data for charts
// @access  Admin only
router.get('/dashboard', async (req, res) => {
  try {
    const { days = 7 } = req.query;
    
    // Get data for the last N days
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    // Get daily login statistics
    const dailyStats = await SystemLog.aggregate([
      {
        $match: {
          timestamp: { $gte: startDate },
          action: { $in: ['login_success', 'login_failure'] }
        }
      },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } },
            action: '$action'
          },
          count: { $sum: 1 }
        }
      },
      {
        $group: {
          _id: '$_id.date',
          successful: {
            $sum: {
              $cond: [{ $eq: ['$_id.action', 'login_success'] }, '$count', 0]
            }
          },
          failed: {
            $sum: {
              $cond: [{ $eq: ['$_id.action', 'login_failure'] }, '$count', 0]
            }
          }
        }
      },
      {
        $sort: { _id: 1 }
      }
    ]);

    // Get user registration trend
    const registrationTrend = await User.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 }
        }
      },
      {
        $sort: { _id: 1 }
      }
    ]);

    // Get face training completion trend
    const faceTrainingTrend = await SystemLog.aggregate([
      {
        $match: {
          timestamp: { $gte: startDate },
          action: 'face_training',
          'details.trainingComplete': true
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } },
          count: { $sum: 1 }
        }
      },
      {
        $sort: { _id: 1 }
      }
    ]);

    // Get security events breakdown
    const securityEvents = await SystemLog.aggregate([
      {
        $match: {
          timestamp: { $gte: startDate },
          action: { 
            $in: ['login_failure', 'anti_spoofing_check', 'face_verification', 'account_locked'] 
          }
        }
      },
      {
        $group: {
          _id: '$action',
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        dailyLoginStats: dailyStats,
        registrationTrend,
        faceTrainingTrend,
        securityEvents,
        dateRange: {
          start: startDate.toISOString(),
          end: new Date().toISOString(),
          days: parseInt(days)
        }
      }
    });

  } catch (error) {
    console.error('Get dashboard data error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching dashboard data'
    });
  }
});

module.exports = router;
