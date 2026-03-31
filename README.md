# 🔐 Multi-Factor Authentication System with Face Recognition & Anti-Spoofing

A comprehensive, production-ready multi-factor authentication system featuring advanced face recognition, anti-spoofing technology, and device fingerprinting.

## 🌟 Features

### 🔒 Multi-Factor Authentication
- **Password Authentication** - Secure bcrypt password hashing
- **Face Recognition** - AI-powered biometric authentication using face-api.js
- **Anti-Spoofing Detection** - Advanced protection against photos, videos, and deepfakes
- **Device Fingerprinting** - Automatic device recognition and verification
- **Email OTP** - One-time password verification for new devices

### 🛡️ Security Features
- **Real-time Face Detection** - Live face verification with quality checks
- **Blink Detection** - Anti-spoofing through eye movement analysis
- **Movement Detection** - Head movement verification for liveness
- **Texture Analysis** - Advanced spoofing detection algorithms
- **Rate Limiting** - Protection against brute force attacks
- **Session Management** - Secure JWT token handling
- **Account Lockout** - Automatic protection after failed attempts

### 👤 User Management
- **User Registration** - Secure account creation with validation
- **Face Training** - Multi-angle face capture for accuracy
- **Profile Management** - User profile and security settings
- **Activity Monitoring** - Comprehensive login history and security events
- **Trusted Devices** - Device management and removal

### 👨‍💼 Admin Dashboard
- **User Management** - Block/unblock users, view details
- **System Analytics** - Real-time charts and statistics
- **Security Monitoring** - Failed login attempts and suspicious activities
- **System Logs** - Comprehensive audit trail
- **Dashboard Insights** - Login trends and security metrics

## 🏗️ Architecture

### Backend (Node.js + Express + Python)
```
server/
├── models/           # MongoDB schemas (User, SystemLog)
├── routes/           # API endpoints (auth, admin, user)
├── middleware/       # Authentication, error handling
├── utils/           # Face recognition, email service
│   ├── python_hash_service.py  # Python password/OTP hashing service
│   └── hash_wrapper.py         # Python hash wrapper
└── server.js        # Main application entry
```

**Note:** Password and OTP hashing is performed by Python service (`python_hash_service.py`) for enhanced security. Node.js handles API logic while Python handles cryptographic operations.

### Frontend (React + Vite)
```
client/
├── src/
│   ├── components/   # Reusable UI components
│   ├── contexts/     # React Context (Auth)
│   ├── pages/        # Application pages
│   └── utils/        # Helper functions
├── public/          # Static assets
└── dist/           # Production build
```

### Database (MongoDB)
- **Users Collection** - User profiles, face embeddings, trusted devices
- **SystemLogs Collection** - Security events, login attempts, admin actions

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm
- MongoDB 4.4+
- Modern web browser with camera access
- Email service (Gmail/SMTP) for OTP

### 1. Clone Repository
```bash
git clone <repository-url>
cd multi-factor-auth-system
```

### 2. Install Dependencies
```bash
# Install root dependencies
npm install

# Install all dependencies (backend + frontend)
npm run install-all
```

### 3. Environment Setup

Create `server/.env` file:
```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Database
MONGODB_URI=mongodb://localhost:27017/mfa_system

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_here_make_it_long_and_random
JWT_EXPIRE=7d

# Email Configuration (Gmail example)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password

# Face Recognition
FACE_RECOGNITION_THRESHOLD=0.6
ANTI_SPOOFING_ENABLED=true

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### 4. Setup Face Detection Models

Download face-api.js models to `client/public/models/`:
```bash
# Create models directory
mkdir -p client/public/models

# Download required models (you'll need to get these from face-api.js)
# - tiny_face_detector_model-weights_manifest.json
# - tiny_face_detector_model-shard1
# - face_landmark_68_model-weights_manifest.json
# - face_landmark_68_model-shard1
# - face_recognition_model-weights_manifest.json
# - face_recognition_model-shard1
```

### 5. Start Development Servers
```bash
# Start both backend and frontend
npm run dev

# Or start individually:
npm run server  # Backend on http://localhost:5000
npm run client  # Frontend on http://localhost:5173
```

### 6. Create Admin User

Access MongoDB and create an admin user:
```javascript
// Connect to MongoDB
use mfa_system

// Create admin user
db.users.insertOne({
  name: "Admin User",
  email: "admin@example.com",
  password: "$2a$12$hashed_password_here", // Use bcrypt to hash
  role: "admin",
  isActive: true,
  isBlocked: false,
  faceTrainingComplete: false,
  trustedDevices: [],
  loginAttempts: [],
  failedLoginAttempts: 0,
  faceEmbeddings: [],
  createdAt: new Date(),
  updatedAt: new Date()
})
```

## 📱 Usage Guide

### User Registration Flow
1. **Sign Up** - Enter name, email, and secure password
2. **Face Training** - Capture 5 face images from different angles
3. **Email Verification** - Confirm email address
4. **Complete Setup** - Account ready for secure login

### Login Flow
1. **Password Entry** - Enter email and password
2. **Face Verification** - Live face recognition check
3. **Anti-Spoofing** - Automatic liveness detection
4. **Device Check** - New device triggers email OTP
5. **Access Granted** - Secure dashboard access

### Admin Features
- **User Management** - View, block, and manage all users
- **Security Dashboard** - Monitor login attempts and threats
- **System Analytics** - View usage statistics and trends
- **Audit Logs** - Comprehensive security event logging

## 🔧 API Documentation

### Authentication Endpoints

#### POST `/api/auth/register`
Register a new user account.

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecurePass123"
}
```

**Response:**
```json
{
  "success": true,
  "message": "User registered successfully",
  "token": "jwt_token_here",
  "user": {
    "id": "user_id",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user"
  }
}
```

#### POST `/api/auth/login`
Initiate login process with password verification.

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "SecurePass123"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Password verified. Proceed to face verification.",
  "step": "face_verification",
  "userId": "user_id",
  "requiresOTP": false
}
```

#### POST `/api/auth/train-face`
Upload face images for training (multipart/form-data).

**Form Data:**
- `userId`: User ID from login step
- `faceImage`: Image file (JPEG/PNG)

#### POST `/api/auth/verify-face`
Verify face for login (multipart/form-data).

**Form Data:**
- `userId`: User ID from login step
- `faceImage`: Image file (JPEG/PNG)

#### POST `/api/auth/verify-otp`
Verify email OTP for new device.

**Request Body:**
```json
{
  "userId": "user_id",
  "otp": "123456"
}
```

### User Endpoints

#### GET `/api/user/profile`
Get user profile information.

#### PUT `/api/user/profile`
Update user profile.

#### GET `/api/user/activity`
Get user activity history.

#### GET `/api/user/trusted-devices`
Get list of trusted devices.

### Admin Endpoints

#### GET `/api/admin/users`
Get all users with pagination and filtering.

#### PUT `/api/admin/users/:id/block`
Block or unblock a user.

#### GET `/api/admin/logs`
Get system logs with filtering.

#### GET `/api/admin/stats`
Get system statistics and analytics.

## 🔒 Security Considerations

### Face Recognition Security
- **Encrypted Storage** - Face embeddings are encrypted at rest
- **No Raw Images** - Only mathematical representations stored
- **Anti-Spoofing** - Multiple detection algorithms prevent bypassing
- **Quality Checks** - Minimum quality requirements for face images

### Authentication Security
- **Password Hashing** - bcrypt with salt rounds
- **JWT Tokens** - Secure token-based authentication
- **Rate Limiting** - Protection against brute force attacks
- **Account Lockout** - Automatic lockout after failed attempts

### Data Protection
- **HTTPS Only** - All communications encrypted in transit
- **Input Validation** - Comprehensive request validation
- **SQL Injection Protection** - Parameterized queries
- **XSS Protection** - Input sanitization and CSP headers

## 🧪 Testing

### Manual Testing
1. **Registration Flow** - Test complete user registration
2. **Face Training** - Verify face capture and training
3. **Login Process** - Test all authentication steps
4. **Admin Features** - Verify admin dashboard functionality
5. **Security Features** - Test anti-spoofing and rate limiting

### Browser Compatibility
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## 📊 Performance Optimization

### Frontend
- **Code Splitting** - Lazy loading of components
- **Image Optimization** - Compressed face detection models
- **Caching** - Browser caching for static assets
- **Bundle Analysis** - Optimized build size

### Backend
- **Database Indexing** - Optimized MongoDB queries
- **Connection Pooling** - Efficient database connections
- **Compression** - Gzip compression for responses
- **Caching** - Redis caching for frequent queries (optional)

## 🚀 Production Deployment

### Environment Setup
```bash
# Production environment variables
NODE_ENV=production
PORT=5000
MONGODB_URI=mongodb://production-server:27017/mfa_system
JWT_SECRET=production_secret_key
```

### Build Process
```bash
# Build frontend
npm run build

# Start production server
npm start
```

### Docker Deployment
```dockerfile
# Dockerfile example
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 5000
CMD ["npm", "start"]
```

### Security Checklist
- [ ] HTTPS enabled with valid SSL certificate
- [ ] Environment variables secured
- [ ] Database access restricted
- [ ] Rate limiting configured
- [ ] Monitoring and logging enabled
- [ ] Regular security updates applied

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:
- Create an issue on GitHub
- Check the documentation
- Review the API endpoints
- Test with the provided examples

## 🔄 Version History

### v1.0.0 (Current)
- Initial release
- Complete MFA system
- Face recognition with anti-spoofing
- Admin dashboard
- User management
- Security monitoring

---

**Built with ❤️ using Node.js, React, MongoDB, and face-api.js**
