require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

// Admin email
const ADMIN_EMAIL = 'admin@mfa.com';

async function resetAdminFace() {
  try {
    // Connect to MongoDB
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/mfa_system';
    console.log('Connecting to MongoDB...');
    await mongoose.connect(mongoUri);
    console.log('✅ Connected to MongoDB');

    // Find admin user
    const admin = await User.findOne({ email: ADMIN_EMAIL });
    
    if (!admin) {
      console.error('❌ Admin user not found!');
      console.error('Email:', ADMIN_EMAIL);
      console.error('Please create admin first using: node scripts/createAdmin.js');
      await mongoose.disconnect();
      process.exit(1);
    }

    // Reset face data
    admin.faceEmbeddings = [];
    admin.faceTrainingComplete = false;
    await admin.save();

    console.log('✅ Admin face data reset successfully!');
    console.log('=============================');
    console.log('Face embeddings cleared');
    console.log('Face training status: Not Complete');
    console.log('=============================');
    console.log('Next steps:');
    console.log('1. Login with admin credentials');
    console.log('2. Complete face training (5 face captures)');
    console.log('3. You can then use face recognition for login');
    console.log('=============================');

  } catch (error) {
    console.error('❌ Error resetting admin face:', error.message);
    console.error('Full error:', error);
    
    if (error.message.includes('ECONNREFUSED') || error.message.includes('connect')) {
      console.error('\n💡 Troubleshooting:');
      console.error('1. Make sure MongoDB is running');
      console.error('2. Check MongoDB service: Press Win+R, type "services.msc", find MongoDB and start it');
    }
    
    process.exit(1);
  } finally {
    if (mongoose.connection.readyState === 1) {
      await mongoose.disconnect();
      console.log('Disconnected from MongoDB');
    }
  }
}

resetAdminFace();

