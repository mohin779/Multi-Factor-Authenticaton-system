# First Time Setup - Admin Login Issue Fix

## Problem: "Invalid Credentials" on First Login

If you're getting "Invalid credentials" when trying to login with admin credentials, follow these steps:

---

## ✅ Step-by-Step Solution

### Step 1: Make Sure MongoDB is Running

1. Press `Win + R`
2. Type: `services.msc` and press Enter
3. Find **"MongoDB"** in the list
4. If status is "Stopped", right-click → **Start**
5. Wait until status shows "Running"

**OR** Start MongoDB manually:
```powershell
mongod --dbpath C:\data\db
```
(Keep this terminal open)

---

### Step 2: Verify .env File Exists

1. Navigate to: `server\.env`
2. Make sure it contains:
   ```env
   MONGODB_URI=mongodb://localhost:27017/mfa_system
   ```
3. If `.env` doesn't exist, create it with the above content

---

### Step 3: Create Admin Account

1. Open **PowerShell** or **Command Prompt**
2. Navigate to server folder:
   ```powershell
   cd server
   ```
3. Run the admin creation script:
   ```powershell
   node scripts/createAdmin.js
   ```

**Expected Output:**
```
Connecting to MongoDB...
✅ Connected to MongoDB
✅ Admin user created successfully!
=============================
Email: admin@mfa.com
Password: Admin@123
=============================
Login at: http://localhost:5173/login
Admin panel: http://localhost:5173/admin
```

---

### Step 4: Verify Admin Was Created

If you see "Admin user already exists!" but still can't login:

**Option A: Delete and Recreate Admin**
1. Open MongoDB Compass or MongoDB shell
2. Connect to: `mongodb://localhost:27017/mfa_system`
3. Go to `users` collection
4. Find and delete the admin user with email `admin@mfa.com`
5. Run `node scripts/createAdmin.js` again

**Option B: Check Password Hash**
The password should be automatically hashed. If it's not working, the admin might have been created incorrectly.

---

### Step 5: Start the Application

**Terminal 1 - Backend:**
```powershell
cd server
npm run dev
```

Wait for:
```
🚀 Server running on port 5000
✅ Connected to MongoDB
✅ Email service is ready to send messages
```

**Terminal 2 - Frontend:**
```powershell
cd client
npm run dev
```

Wait for:
```
VITE v4.x.x  ready in xxx ms
➜  Local:   http://localhost:5173/
```

---

### Step 6: Login

1. Open browser: `http://localhost:5173`
2. Click "Sign in" or go to login page
3. Enter credentials:
   - **Email:** `admin@mfa.com`
   - **Password:** `Admin@123`
4. Click "Sign In"

---

## 🔧 Troubleshooting

### Issue: "Admin user already exists!" but can't login

**Solution:**
1. Delete the existing admin from MongoDB
2. Run `node scripts/createAdmin.js` again
3. Make sure MongoDB is running before creating admin

### Issue: "Error creating admin: connect ECONNREFUSED"

**Solution:**
- MongoDB is not running
- Start MongoDB service (see Step 1)

### Issue: "Error creating admin: MONGODB_URI not found"

**Solution:**
- Create `server/.env` file with:
  ```env
  MONGODB_URI=mongodb://localhost:27017/mfa_system
  ```

### Issue: Still getting "Invalid credentials"

**Solution:**
1. Make sure you're using exact credentials:
   - Email: `admin@mfa.com` (lowercase, no spaces)
   - Password: `Admin@123` (capital A, @ symbol, 123)
2. Check MongoDB - verify admin user exists:
   ```powershell
   # Open MongoDB shell
   mongosh
   use mfa_system
   db.users.findOne({email: "admin@mfa.com"})
   ```
3. Delete and recreate admin:
   ```powershell
   # In MongoDB shell
   db.users.deleteOne({email: "admin@mfa.com"})
   # Then run: node scripts/createAdmin.js
   ```

---

## ✅ Success Checklist

Before trying to login, make sure:

- [ ] MongoDB service is running
- [ ] `server/.env` file exists with `MONGODB_URI`
- [ ] Admin account was created successfully (`node scripts/createAdmin.js`)
- [ ] Backend server is running (`npm run dev` in server folder)
- [ ] Frontend server is running (`npm run dev` in client folder)
- [ ] Using correct credentials: `admin@mfa.com` / `Admin@123`

---

## 📝 Important Notes

1. **Admin account must be created BEFORE first login**
2. **MongoDB must be running** before creating admin
3. **Password is case-sensitive**: `Admin@123` (not `admin@123`)
4. **Email is case-insensitive** but use: `admin@mfa.com`
5. **Admin doesn't need face training** - can login directly after OTP

---

## 🆘 Still Having Issues?

If you're still unable to login:

1. **Check backend terminal** for error messages
2. **Check MongoDB connection** - make sure it's running
3. **Verify admin exists in database**:
   - Use MongoDB Compass
   - Connect to: `mongodb://localhost:27017`
   - Check `mfa_system` database → `users` collection
   - Look for email: `admin@mfa.com`

4. **Try creating a regular user** first:
   - Go to registration page
   - Create a test user
   - If that works, the issue is with admin creation
   - If that doesn't work, the issue is with MongoDB connection

---

**After following these steps, you should be able to login successfully!** 🎉

