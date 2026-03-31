# Reset Admin Face Data - Guide

## Problem: Face Not Matching on New PC

When you move the database to a new PC, the admin's face embeddings from the old PC won't match the new camera/environment. You need to reset and retrain the admin's face.

---

## ✅ Quick Solution

### Step 1: Make Sure MongoDB is Running

1. Press `Win + R`
2. Type: `services.msc` and press Enter
3. Find **"MongoDB"** → Right-click → **Start**

---

### Step 2: Reset Admin Face Data

Open **PowerShell** or **Command Prompt**:

```powershell
cd server
node scripts/resetAdminFace.js
```

**Expected Output:**
```
✅ Connected to MongoDB
✅ Admin face data reset successfully!
=============================
Face embeddings cleared
Face training status: Not Complete
=============================
Next steps:
1. Login with admin credentials
2. Complete face training (5 face captures)
3. You can then use face recognition for login
=============================
```

---

### Step 3: Login and Retrain Face

1. **Start the application** (if not running):
   - Terminal 1: `cd server` → `npm run dev`
   - Terminal 2: `cd client` → `npm run dev`

2. **Open browser**: `http://localhost:5173`

3. **Login with admin credentials**:
   - Email: `admin@mfa.com`
   - Password: `Admin@123`

4. **Complete OTP verification** (sent to email)

5. **Complete Face Training**:
   - You'll be redirected to face training page
   - Capture 5 face images from different angles:
     - Front view
     - Slight left
     - Slight right
     - Slight up
     - Natural pose
   - Wait for "Training Complete!" message

6. **Login Complete**: You'll be redirected to admin dashboard

---

## 🔄 Alternative: Manual Reset via MongoDB

If the script doesn't work, you can reset manually:

### Using MongoDB Compass:

1. Open **MongoDB Compass**
2. Connect to: `mongodb://localhost:27017`
3. Go to `mfa_system` database
4. Open `users` collection
5. Find admin user (email: `admin@mfa.com`)
6. Click **Edit** (pencil icon)
7. Set:
   - `faceEmbeddings`: `[]` (empty array)
   - `faceTrainingComplete`: `false`
8. Click **Update**

### Using MongoDB Shell:

```javascript
// Open MongoDB shell
mongosh

// Connect to database
use mfa_system

// Reset admin face data
db.users.updateOne(
  { email: "admin@mfa.com" },
  { 
    $set: { 
      faceEmbeddings: [],
      faceTrainingComplete: false
    }
  }
)

// Verify
db.users.findOne({ email: "admin@mfa.com" }, { faceEmbeddings: 1, faceTrainingComplete: 1 })
```

---

## 📝 What Gets Reset

When you run the reset script:

- ✅ **Face Embeddings**: All stored face data is cleared
- ✅ **Face Training Status**: Set to "Not Complete"
- ✅ **Login Flow**: Admin will need to complete face training on next login

**What's NOT affected:**
- ❌ Password remains the same
- ❌ Email remains the same
- ❌ Admin role remains the same
- ❌ Other user data remains unchanged

---

## 🎯 After Reset - Login Flow

1. **Email + Password** → Enter `admin@mfa.com` / `Admin@123`
2. **OTP Verification** → Check email for 6-digit code
3. **Face Training** → Capture 5 face images (first time after reset)
4. **Admin Dashboard** → Access granted

---

## 🔧 Troubleshooting

### Issue: "Admin user not found"

**Solution:**
1. Create admin first:
   ```powershell
   node scripts/createAdmin.js
   ```
2. Then reset face:
   ```powershell
   node scripts/resetAdminFace.js
   ```

### Issue: "MongoDB connection error"

**Solution:**
- Make sure MongoDB service is running
- Check `server/.env` has correct `MONGODB_URI`

### Issue: Face training not appearing after reset

**Solution:**
1. Verify reset was successful:
   ```powershell
   node scripts/resetAdminFace.js
   ```
2. Logout and login again
3. Clear browser cache if needed

### Issue: Still can't login after face training

**Solution:**
1. Make sure you completed all 5 face captures
2. Wait for "Training Complete!" message
3. Try logging in again
4. If still failing, reset face again and retrain

---

## 💡 Tips

1. **Good Lighting**: Ensure your face is well-lit during training
2. **Clear Background**: Use a plain background
3. **Remove Glasses**: If possible, remove glasses for better accuracy
4. **Stay Still**: Follow instructions and stay still during capture
5. **Multiple Angles**: Make sure to capture all 5 required angles

---

## ✅ Success Checklist

After reset and retrain:

- [ ] Face data reset successfully
- [ ] Logged in with admin credentials
- [ ] Completed OTP verification
- [ ] Completed face training (5 captures)
- [ ] Successfully accessed admin dashboard
- [ ] Can login again with face recognition

---

**After following these steps, your admin face will be trained for the new PC!** 🎉

