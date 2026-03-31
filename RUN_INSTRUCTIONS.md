# Multi-Factor Authentication System - Run Instructions

## Quick Start

### 1. Install Dependencies
```powershell
cd C:\Users\user\Multi-Factor-Authenticaton-system-main
npm run install-all
```

### 2. Start MongoDB (if not running)
Make sure MongoDB is running on `localhost:27017`

### 3. Start Backend Server
```powershell
cd server
npm run dev
```
Server runs at: `http://localhost:5000`

### 4. Start Frontend (new terminal)
```powershell
cd client
npm run dev
```
Frontend runs at: `http://localhost:5173`

---

## Admin Panel Access

### Create Admin User (one-time)
```powershell
cd server
node scripts/createAdmin.js
```

### Admin Credentials
- **Email:** `admin@mfa.com`
- **Password:** `Admin@123`
- **Admin Panel URL:** `http://localhost:5173/admin`

### Admin Features
- View all registered users
- Block/unblock users
- View login history and timestamps
- View system logs and security events
- Monitor failed login attempts
- View face training statistics
- Real-time analytics dashboard

---

## Data Storage

### MongoDB Collections
1. **users** - User accounts, passwords (hashed), face embeddings
2. **systemlogs** - All system activities, login attempts, security events

### What's Stored
| Data | Storage | Security |
|------|---------|----------|
| Passwords | MongoDB | bcrypt hashed (salt: 12) |
| Face Data | MongoDB | 128-dimension embeddings (not images) |
| Login History | MongoDB | Timestamps, IP, device info |
| OTP | MongoDB | SHA256 hashed, expires in 10 min |

### No Images Stored
- Face images are **NOT stored** on server
- Only mathematical face embeddings (128 numbers) are saved
- Embeddings cannot be reversed to recreate faces

---

## Email Configuration (OTP)

Already configured with:
- **Email:** `bitmca4@gmail.com`
- **App Password:** `dnmp pahf cyhy tdod`

OTP emails are sent automatically for:
- New device login
- Password reset

---

## User Registration Flow

1. User enters name, email, password
2. Password hashed with bcrypt
3. Welcome email sent
4. Redirect to face training
5. Capture 5 face poses
6. Face embeddings stored in MongoDB
7. Registration complete

## Login Flow (3-Factor)

1. **Factor 1:** Email + Password
2. **Factor 2:** Face Recognition (compared with stored embeddings)
3. **Factor 3:** OTP via email (for new devices only)

---

## Troubleshooting

### "Registration failed"
- Password must have: 6+ chars, uppercase, lowercase, number
- Example: `Test@123`

### "Face not detected"
- Ensure good lighting
- Face the camera directly
- Wait for models to load

### "Session expired"
- Clear browser localStorage
- Login again

### MongoDB connection error
- Ensure MongoDB is running: `mongod`

---

## Project Structure

```
├── client/                 # React frontend
│   ├── src/
│   │   ├── pages/
│   │   │   ├── auth/       # Login, Register, Face Training
│   │   │   ├── dashboard/  # User & Admin dashboards
│   │   │   └── admin/      # Admin panel pages
│   │   └── components/
│   │       └── face/       # Face capture component
│   └── public/models/      # face-api.js models
│
├── server/                 # Node.js backend
│   ├── models/             # MongoDB schemas
│   ├── routes/             # API endpoints
│   ├── middleware/         # Auth, error handling
│   ├── utils/              # Email, face recognition
│   └── scripts/            # Admin creation script
```

---

## API Endpoints

### Auth
- `POST /api/auth/register` - Register user
- `POST /api/auth/login` - Login (password check)
- `POST /api/auth/train-face` - Store face embedding
- `POST /api/auth/verify-face` - Verify face for login
- `POST /api/auth/verify-otp` - Verify OTP code

### Admin (requires admin role)
- `GET /api/admin/users` - List all users
- `GET /api/admin/stats` - System statistics
- `GET /api/admin/logs` - System logs
- `PUT /api/admin/users/:id/block` - Block user

### User
- `GET /api/user/profile` - Get profile
- `GET /api/user/activity` - Login history
- `PUT /api/user/profile` - Update profile
