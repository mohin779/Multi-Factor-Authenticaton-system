const jwt = require('jsonwebtoken');
const User = require('../models/User');
const SystemLog = require('../models/SystemLog');

// JWT Secret with fallback for development
const JWT_SECRET = process.env.JWT_SECRET || 'default_jwt_secret_change_in_production_123456789';

// Middleware to verify JWT token
const authenticate = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.'
      });
    }
    
    // Verify token
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Get user from database
    const user = await User.findById(decoded.userId).select('-password');
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid token. User not found.'
      });
    }
    
    // Check if user is active
    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Account is deactivated.'
      });
    }
    
    // Check if user is blocked
    if (user.isBlocked) {
      return res.status(401).json({
        success: false,
        message: 'Account is blocked. Contact administrator.'
      });
    }
    
    // Check if account is locked
    if (user.isLocked) {
      return res.status(401).json({
        success: false,
        message: 'Account is temporarily locked due to multiple failed login attempts.'
      });
    }
    
    // Add user to request object
    req.user = user;
    next();
    
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token.'
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token expired.'
      });
    }
    
    console.error('Authentication error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during authentication.'
    });
  }
};

// Middleware to check if user is admin
const requireAdmin = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }
    
    if (req.user.role !== 'admin') {
      // Log unauthorized admin access attempt
      await SystemLog.logAction({
        userId: req.user._id,
        action: 'admin_action',
        details: {
          attempted_action: req.originalUrl,
          result: 'unauthorized'
        },
        severity: 'warning',
        ip: req.ip,
        userAgent: req.get('User-Agent')
      });
      
      return res.status(403).json({
        success: false,
        message: 'Admin access required.'
      });
    }
    
    next();
  } catch (error) {
    console.error('Admin authorization error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during authorization.'
    });
  }
};

// Middleware to generate device fingerprint
const generateDeviceFingerprint = (req, res, next) => {
  const crypto = require('crypto');
  
  const userAgent = req.get('User-Agent') || '';
  const acceptLanguage = req.get('Accept-Language') || '';
  const acceptEncoding = req.get('Accept-Encoding') || '';
  const ip = req.ip || req.connection.remoteAddress || '';
  
  // Create a unique fingerprint based on request headers and IP
  const fingerprintData = `${userAgent}|${acceptLanguage}|${acceptEncoding}|${ip}`;
  const deviceFingerprint = crypto
    .createHash('sha256')
    .update(fingerprintData)
    .digest('hex');
  
  req.deviceFingerprint = deviceFingerprint;
  req.deviceInfo = {
    userAgent,
    ip,
    acceptLanguage,
    acceptEncoding,
    // Parse user agent for browser and OS info
    browser: extractBrowserInfo(userAgent),
    os: extractOSInfo(userAgent)
  };
  
  next();
};

// Helper function to extract browser info from user agent
function extractBrowserInfo(userAgent) {
  const browsers = {
    'Chrome': /Chrome\/([0-9.]+)/,
    'Firefox': /Firefox\/([0-9.]+)/,
    'Safari': /Safari\/([0-9.]+)/,
    'Edge': /Edge\/([0-9.]+)/,
    'Opera': /Opera\/([0-9.]+)/
  };
  
  for (const [browser, regex] of Object.entries(browsers)) {
    const match = userAgent.match(regex);
    if (match) {
      return `${browser} ${match[1]}`;
    }
  }
  
  return 'Unknown Browser';
}

// Helper function to extract OS info from user agent
function extractOSInfo(userAgent) {
  const systems = {
    'Windows': /Windows NT ([0-9.]+)/,
    'macOS': /Mac OS X ([0-9_.]+)/,
    'Linux': /Linux/,
    'Android': /Android ([0-9.]+)/,
    'iOS': /OS ([0-9_]+)/
  };
  
  for (const [os, regex] of Object.entries(systems)) {
    const match = userAgent.match(regex);
    if (match) {
      return os === 'Linux' ? 'Linux' : `${os} ${match[1]?.replace(/_/g, '.')}`;
    }
  }
  
  return 'Unknown OS';
}

// Middleware to check if device is trusted
const checkTrustedDevice = async (req, res, next) => {
  try {
    if (!req.user || !req.deviceFingerprint) {
      return next();
    }
    
    const isTrusted = req.user.isTrustedDevice(req.deviceFingerprint);
    req.isTrustedDevice = isTrusted;
    
    if (!isTrusted) {
      // Log new device detection
      await SystemLog.logAction({
        userId: req.user._id,
        action: 'device_added',
        details: {
          deviceFingerprint: req.deviceFingerprint,
          deviceInfo: req.deviceInfo,
          trusted: false
        },
        severity: 'info',
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        deviceFingerprint: req.deviceFingerprint
      });
    }
    
    next();
  } catch (error) {
    console.error('Device check error:', error);
    next(); // Continue even if device check fails
  }
};

// Rate limiting middleware for sensitive operations
const sensitiveOperationLimit = require('express-rate-limit')({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 requests per windowMs for sensitive operations
  message: {
    success: false,
    message: 'Too many sensitive operation attempts, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = {
  authenticate,
  requireAdmin,
  generateDeviceFingerprint,
  checkTrustedDevice,
  sensitiveOperationLimit
};
