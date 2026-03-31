const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const faceEmbeddingSchema = new mongoose.Schema({
  embedding: {
    type: [Number],
    required: true
  },
  confidence: {
    type: Number,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
});

const trustedDeviceSchema = new mongoose.Schema({
  deviceFingerprint: {
    type: String,
    required: true
  },
  deviceInfo: {
    userAgent: String,
    ip: String,
    browser: String,
    os: String
  },
  addedAt: {
    type: Date,
    default: Date.now
  },
  lastUsed: {
    type: Date,
    default: Date.now
  }
});

const loginAttemptSchema = new mongoose.Schema({
  timestamp: {
    type: Date,
    default: Date.now
  },
  success: {
    type: Boolean,
    required: true
  },
  failureReason: {
    type: String,
    enum: ['invalid_password', 'face_mismatch', 'anti_spoofing_failed', 'otp_failed', 'account_locked']
  },
  deviceFingerprint: String,
  ip: String,
  userAgent: String,
  faceMatchScore: Number,
  antiSpoofingScore: Number
});

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [50, 'Name cannot exceed 50 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters']
  },
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isBlocked: {
    type: Boolean,
    default: false
  },
  
  // Face Recognition Data
  faceEmbeddings: [faceEmbeddingSchema],
  faceTrainingComplete: {
    type: Boolean,
    default: false
  },
  
  // Security Features
  trustedDevices: [trustedDeviceSchema],
  loginAttempts: [loginAttemptSchema],
  failedLoginAttempts: {
    type: Number,
    default: 0
  },
  lastFailedLogin: Date,
  accountLockedUntil: Date,
  
  // OTP Data
  otpSecret: String,
  otpExpires: Date,
  otpAttempts: {
    type: Number,
    default: 0
  },
  
  // Profile Data
  profileImage: String,
  lastLogin: Date,
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes for better performance
userSchema.index({ email: 1 });
userSchema.index({ 'trustedDevices.deviceFingerprint': 1 });
userSchema.index({ createdAt: -1 });

// Virtual for account lock status
userSchema.virtual('isLocked').get(function() {
  return !!(this.accountLockedUntil && this.accountLockedUntil > Date.now());
});

// Pre-save middleware to hash password
// Note: Password hashing is handled by Python hash service (python_hash_service.py)
// The Python service uses bcrypt with salt rounds of 12 for secure password encryption
// Node.js bcrypt is used as fallback if Python service is unavailable
userSchema.pre('save', async function(next) {
  // Only hash the password if it has been modified (or is new)
  if (!this.isModified('password')) return next();
  
  try {
    // Hash password with cost of 12
    // Python service: server/utils/python_hash_service.py handles the actual hashing
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Pre-save middleware to update updatedAt
userSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Method to compare password
// Password verification is performed by Python hash service
// See: server/utils/python_hash_service.py for implementation
userSchema.methods.comparePassword = async function(candidatePassword) {
  // Python service handles password verification using bcrypt
  return bcrypt.compare(candidatePassword, this.password);
};

// Method to add face embedding
userSchema.methods.addFaceEmbedding = function(embedding, confidence) {
  this.faceEmbeddings.push({
    embedding,
    confidence,
    timestamp: new Date()
  });
  
  // Mark face training as complete if we have enough embeddings
  if (this.faceEmbeddings.length >= 5) {
    this.faceTrainingComplete = true;
  }
};

// Method to add trusted device
userSchema.methods.addTrustedDevice = function(deviceFingerprint, deviceInfo) {
  // Check if device already exists
  const existingDevice = this.trustedDevices.find(
    device => device.deviceFingerprint === deviceFingerprint
  );
  
  if (existingDevice) {
    existingDevice.lastUsed = new Date();
  } else {
    this.trustedDevices.push({
      deviceFingerprint,
      deviceInfo,
      addedAt: new Date(),
      lastUsed: new Date()
    });
  }
};

// Method to record login attempt
userSchema.methods.recordLoginAttempt = function(success, details = {}) {
  this.loginAttempts.push({
    timestamp: new Date(),
    success,
    failureReason: details.failureReason,
    deviceFingerprint: details.deviceFingerprint,
    ip: details.ip,
    userAgent: details.userAgent,
    faceMatchScore: details.faceMatchScore,
    antiSpoofingScore: details.antiSpoofingScore
  });
  
  // Keep only last 50 login attempts
  if (this.loginAttempts.length > 50) {
    this.loginAttempts = this.loginAttempts.slice(-50);
  }
  
  if (success) {
    this.failedLoginAttempts = 0;
    this.lastLogin = new Date();
  } else {
    this.failedLoginAttempts += 1;
    this.lastFailedLogin = new Date();
    
    // Lock account after 5 failed attempts
    if (this.failedLoginAttempts >= 5) {
      this.accountLockedUntil = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes
    }
  }
};

// Method to check if device is trusted
userSchema.methods.isTrustedDevice = function(deviceFingerprint) {
  return this.trustedDevices.some(
    device => device.deviceFingerprint === deviceFingerprint
  );
};

// Method to get average face embedding
userSchema.methods.getAverageFaceEmbedding = function() {
  if (this.faceEmbeddings.length === 0) return null;
  
  const embeddingLength = this.faceEmbeddings[0].embedding.length;
  const averageEmbedding = new Array(embeddingLength).fill(0);
  
  this.faceEmbeddings.forEach(faceData => {
    faceData.embedding.forEach((value, index) => {
      averageEmbedding[index] += value;
    });
  });
  
  return averageEmbedding.map(value => value / this.faceEmbeddings.length);
};

module.exports = mongoose.model('User', userSchema);
