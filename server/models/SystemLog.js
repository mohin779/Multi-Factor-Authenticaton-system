const mongoose = require('mongoose');

const systemLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false // Some logs might not be user-specific
  },
  action: {
    type: String,
    required: true,
    enum: [
      'user_registration',
      'login_success',
      'login_failure',
      'logout',
      'face_training',
      'face_verification',
      'anti_spoofing_check',
      'otp_sent',
      'otp_verified',
      'otp_failed',
      'device_added',
      'device_removed',
      'account_locked',
      'account_unlocked',
      'password_changed',
      'password_reset_requested',
      'profile_updated',
      'admin_action',
      'system_error'
    ]
  },
  details: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  severity: {
    type: String,
    enum: ['info', 'warning', 'error', 'critical'],
    default: 'info'
  },
  ip: String,
  userAgent: String,
  deviceFingerprint: String,
  timestamp: {
    type: Date,
    default: Date.now
  },
  
  // Additional metadata
  metadata: {
    faceMatchScore: Number,
    antiSpoofingScore: Number,
    processingTime: Number, // in milliseconds
    errorCode: String,
    errorMessage: String
  }
});

// Indexes for better query performance
systemLogSchema.index({ userId: 1, timestamp: -1 });
systemLogSchema.index({ action: 1, timestamp: -1 });
systemLogSchema.index({ severity: 1, timestamp: -1 });
systemLogSchema.index({ timestamp: -1 });

// Static method to log an action
systemLogSchema.statics.logAction = async function(actionData) {
  try {
    const log = new this({
      userId: actionData.userId,
      action: actionData.action,
      details: actionData.details || {},
      severity: actionData.severity || 'info',
      ip: actionData.ip,
      userAgent: actionData.userAgent,
      deviceFingerprint: actionData.deviceFingerprint,
      metadata: actionData.metadata || {}
    });
    
    await log.save();
    return log;
  } catch (error) {
    console.error('Error logging action:', error);
    // Don't throw error to avoid breaking the main flow
  }
};

// Static method to get user activity
systemLogSchema.statics.getUserActivity = async function(userId, limit = 50) {
  return this.find({ userId })
    .sort({ timestamp: -1 })
    .limit(limit)
    .select('action details timestamp severity metadata');
};

// Static method to get system statistics
systemLogSchema.statics.getSystemStats = async function(timeframe = 24) {
  const startTime = new Date(Date.now() - timeframe * 60 * 60 * 1000);
  
  const stats = await this.aggregate([
    {
      $match: {
        timestamp: { $gte: startTime }
      }
    },
    {
      $group: {
        _id: '$action',
        count: { $sum: 1 },
        lastOccurrence: { $max: '$timestamp' }
      }
    },
    {
      $sort: { count: -1 }
    }
  ]);
  
  return stats;
};

// Static method to get failed login attempts
systemLogSchema.statics.getFailedLogins = async function(timeframe = 24) {
  const startTime = new Date(Date.now() - timeframe * 60 * 60 * 1000);
  
  return this.find({
    action: 'login_failure',
    timestamp: { $gte: startTime }
  })
  .populate('userId', 'name email')
  .sort({ timestamp: -1 })
  .limit(100);
};

// Static method to get suspicious activities
systemLogSchema.statics.getSuspiciousActivities = async function(timeframe = 24) {
  const startTime = new Date(Date.now() - timeframe * 60 * 60 * 1000);
  
  return this.find({
    $or: [
      { severity: { $in: ['warning', 'error', 'critical'] } },
      { action: 'anti_spoofing_check', 'metadata.antiSpoofingScore': { $lt: 0.5 } },
      { action: 'login_failure' }
    ],
    timestamp: { $gte: startTime }
  })
  .populate('userId', 'name email')
  .sort({ timestamp: -1 })
  .limit(100);
};

module.exports = mongoose.model('SystemLog', systemLogSchema);
