require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

// Admin credentials
const ADMIN_EMAIL = 'admin@mfa.com';
const ADMIN_PASSWORD = 'Admin@123';
const ADMIN_NAME = 'System Admin';

async function createAdmin() {
  try {
    // Connect to MongoDB - use MONGODB_URI from .env file
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/mfa_system';
    console.log('Connecting to MongoDB...');
    await mongoose.connect(mongoUri);
    console.log('✅ Connected to MongoDB');

    // Check if admin already exists
    const existingAdmin = await User.findOne({ email: ADMIN_EMAIL });
    if (existingAdmin) {
      console.log('⚠️  Admin user already exists!');
      console.log('=============================');
      console.log('Email:', ADMIN_EMAIL);
      console.log('Password:', ADMIN_PASSWORD);
      console.log('=============================');
      console.log('If you forgot the password, delete the admin user from MongoDB and run this script again.');
      await mongoose.disconnect();
      process.exit(0);
    }

    // Create admin user
    const admin = new User({
      name: ADMIN_NAME,
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      role: 'admin',
      faceTrainingComplete: false, // Admin needs face training on first login
      faceEmbeddings: [], // No face data initially
      isActive: true,
      isBlocked: false
    });

    await admin.save();

    console.log('✅ Admin user created successfully!');
    console.log('=============================');
    console.log('Email:', ADMIN_EMAIL);
    console.log('Password:', ADMIN_PASSWORD);
    console.log('=============================');
    console.log('Login at: http://localhost:5173/login');
    console.log('Admin panel: http://localhost:5173/admin');

  } catch (error) {
    console.error('❌ Error creating admin:', error.message);
    console.error('Full error:', error);
    
    // Provide helpful error messages
    if (error.message.includes('ECONNREFUSED') || error.message.includes('connect')) {
      console.error('\n💡 Troubleshooting:');
      console.error('1. Make sure MongoDB is running');
      console.error('2. Check MongoDB service: Press Win+R, type "services.msc", find MongoDB and start it');
      console.error('3. Or start MongoDB manually: mongod --dbpath /path/to/db');
    } else if (error.message.includes('MONGODB_URI')) {
      console.error('\n💡 Troubleshooting:');
      console.error('1. Check your server/.env file');
      console.error('2. Make sure MONGODB_URI is set correctly');
      console.error('3. Default: mongodb://localhost:27017/mfa_system');
    }
    
    process.exit(1);
  } finally {
    if (mongoose.connection.readyState === 1) {
      await mongoose.disconnect();
      console.log('Disconnected from MongoDB');
    }
  }
}

createAdmin();

