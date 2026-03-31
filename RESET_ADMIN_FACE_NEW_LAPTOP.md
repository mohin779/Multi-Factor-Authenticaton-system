# 🔄 Reset Admin Face for New Laptop - Quick Guide

## Problem: "No Face" or Face Not Matching on New Laptop

When you run the project on a different laptop, the admin's face data from the old laptop won't match the new camera. You need to reset and retrain the admin face.

---

## ✅ Quick Solution (3 Steps)

### Step 1: Make Sure MongoDB is Running

1. Press `Win + R`
2. Type: `services.msc` and press Enter
3. Find **"MongoDB"** in the services list
4. If status is **"Stopped"**, right-click → **Start**
5. Wait until status shows **"Running"**

**OR** start MongoDB manually:
```powershell
mongod --dbpath C:\data\db
```
(Keep this terminal open if using manual start)

---

### Step 2: Reset Admin Face Data

1. **Open PowerShell** or **Command Prompt**

2. **Navigate to server folder:**
   ```powershell
   cd C:\path\to\Multi-Factor-Authenticaton-system-main\server
   ```
   *(Replace with your actual project path)*

3. **Run the reset script:**
   ```powershell
   node scripts/resetAdminFace.js
   ```

4. **Expected Output:**
   ```
   Connecting to MongoDB...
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
   Disconnected from MongoDB
   ```

**If you see "Admin user not found":**
- First create admin: `node scripts/createAdmin.js`
- Then run reset script again

---

### Step 3: Login and Complete Face Training

1. **Make sure the application is running:**
   - **Terminal 1:** `cd server` → `npm run dev` (Backend)
   - **Terminal 2:** `cd client` → `npm run dev` (Frontend)

2. **Open browser:** `http://localhost:5173`

3. **Login with admin credentials:**
   - **Email:** `admin@mfa.com`
   - **Password:** `Admin@123`
   - Click **"Sign In"**

4. **Complete OTP Verification:**
   - Check your email (the one configured in `server/.env`)
   - Enter the 6-digit OTP code
   - Click **"Verify"**

5. **Complete Face Training:**
   - You'll be automatically redirected to the face training page
   - **Allow camera access** when browser prompts you
   - Follow the instructions to capture **5 face images**:
     - **Capture 1:** Front view (look directly at camera)
     - **Capture 2:** Slight left (turn head slightly left)
     - **Capture 3:** Slight right (turn head slightly right)
     - **Capture 4:** Slight up (look slightly upward)
     - **Capture 5:** Natural pose (relaxed, natural position)
   - Wait for **"Training Complete!"** message
   - You'll be automatically redirected to the admin dashboard

6. **Done!** Your admin face is now trained for this laptop.

---

## 🎯 Complete Login Flow After Reset

```
1. Email + Password
   ↓
2. OTP Verification (check email)
   ↓
3. Face Training (5 captures) ← NEW STEP
   ↓
4. Admin Dashboard ✅
```

---

## 💡 Tips for Better Face Training

1. **Good Lighting:**
   - Face a window or bright light source
   - Avoid backlighting (don't sit with window behind you)
   - Ensure your face is evenly lit

2. **Clear Background:**
   - Use a plain wall or background
   - Avoid cluttered backgrounds

3. **Camera Position:**
   - Position camera at eye level
   - Sit about 2-3 feet from camera
   - Keep your face centered in frame

4. **During Capture:**
   - **Stay still** when "Capturing..." appears
   - **Follow instructions** for each angle
   - **Wait for confirmation** before moving to next capture
   - **Remove glasses** if possible (for better accuracy)

5. **Face Visibility:**
   - Ensure your full face is visible
   - Don't cover face with hands or objects
   - Keep hair away from face if possible

---

## 🔧 Troubleshooting

### Issue: "Admin user not found"

**Solution:**
```powershell
cd server
node scripts/createAdmin.js
node scripts/resetAdminFace.js
```

---

### Issue: "MongoDB connection error"

**Solution:**
1. Check MongoDB service is running (see Step 1)
2. Verify MongoDB URI in `server/.env`:
   ```
   MONGODB_URI=mongodb://localhost:27017/mfa_system
   ```

---

### Issue: Face training page doesn't appear after login

**Solution:**
1. **Verify reset was successful:**
   ```powershell
   cd server
   node scripts/resetAdminFace.js
   ```
   Should show "Face training status: Not Complete"

2. **Logout and login again:**
   - Clear browser localStorage (F12 → Application → Local Storage → Clear)
   - Or use incognito/private window
   - Login again with admin credentials

3. **Check browser console** (F12) for errors

---

### Issue: "Camera not detected" or "No camera access"

**Solution:**
1. **Check Windows camera permissions:**
   - Windows Settings → Privacy → Camera
   - Allow apps to access camera

2. **Check browser permissions:**
   - Chrome: Settings → Privacy and security → Site Settings → Camera
   - Allow camera for `localhost:5173`
   - Or click the camera icon in address bar → Allow

3. **Test camera in another app** (to verify hardware works)

4. **Try different browser:**
   - Chrome (recommended)
   - Edge
   - Firefox

---

### Issue: "Face not detected" during training

**Solution:**
1. **Improve lighting** (most common issue)
2. **Move closer to camera** (2-3 feet away)
3. **Center your face** in the frame
4. **Wait for models to load** (may take 10-20 seconds first time)
5. **Refresh the page** and try again

---

### Issue: Face training completes but still can't login

**Solution:**
1. **Verify all 5 captures completed:**
   - Check for "Training Complete!" message
   - Should see "5/5 captures" or similar

2. **Check backend terminal** for errors

3. **Try logging in again:**
   - Logout completely
   - Login with email/password
   - Complete OTP
   - Should go directly to face verification (not training)

4. **If still failing, reset and retrain:**
   ```powershell
   cd server
   node scripts/resetAdminFace.js
   ```
   Then login and train again

---

### Issue: "OTP email not received"

**Solution:**
1. **Check email configuration** in `server/.env`:
   ```
   EMAIL_USER=your_email@gmail.com
   EMAIL_PASS=your_app_password
   ```

2. **For Gmail:**
   - Use App Password (not regular password)
   - Enable 2-Step Verification
   - Generate App Password: https://myaccount.google.com/apppasswords

3. **Check spam folder**

4. **Check backend terminal** for email sending errors

---

## 🔄 Alternative: Manual Reset via MongoDB

If the script doesn't work, reset manually:

### Using MongoDB Compass (GUI):

1. **Open MongoDB Compass**
2. **Connect to:** `mongodb://localhost:27017`
3. **Select database:** `mfa_system`
4. **Open collection:** `users`
5. **Find admin user:**
   - Search for: `admin@mfa.com`
   - Click on the document
6. **Edit document:**
   - Click **Edit** (pencil icon)
   - Find `faceEmbeddings` field
   - Set to: `[]` (empty array)
   - Find `faceTrainingComplete` field
   - Set to: `false`
   - Click **Update**

### Using MongoDB Shell:

```powershell
# Open MongoDB shell
mongosh

# Connect to database
use mfa_system

# Reset admin face data
db.users.updateOne(
  { email: "admin@mfa.com" },
  { 
    $set: { 
      faceEmbeddings: [],
      faceTrainingComplete: false
    }
  }
)

# Verify reset
db.users.findOne(
  { email: "admin@mfa.com" }, 
  { faceEmbeddings: 1, faceTrainingComplete: 1 }
)

# Should show:
# {
#   faceEmbeddings: [],
#   faceTrainingComplete: false
# }

# Exit
exit
```

---

## ✅ Success Checklist

After completing all steps:

- [ ] MongoDB is running
- [ ] Reset script ran successfully
- [ ] Application is running (backend + frontend)
- [ ] Logged in with admin credentials
- [ ] Completed OTP verification
- [ ] Completed face training (5 captures)
- [ ] Saw "Training Complete!" message
- [ ] Redirected to admin dashboard
- [ ] Can login again with face recognition

---

## 📝 What Gets Reset

When you run `resetAdminFace.js`:

✅ **Face Embeddings:** All stored face data cleared  
✅ **Face Training Status:** Set to "Not Complete"  
✅ **Login Flow:** Admin will need face training on next login  

**What's NOT affected:**
- ❌ Password remains the same (`Admin@123`)
- ❌ Email remains the same (`admin@mfa.com`)
- ❌ Admin role remains the same
- ❌ Other user data unchanged

---

## 🎉 After Success

Once face training is complete:

1. **You can login normally:**
   - Email + Password
   - Face Verification (will match your new face)
   - OTP (only for new devices)

2. **Face recognition will work** for this laptop's camera

3. **If you move to another laptop again:**
   - Just run `node scripts/resetAdminFace.js` again
   - Complete face training again

---

## 🆘 Still Having Issues?

1. **Check both terminal windows** (backend and frontend) for error messages
2. **Check browser console** (F12 → Console tab) for errors
3. **Verify MongoDB is running** and accessible
4. **Try clearing browser cache** and localStorage
5. **Restart both servers** (stop with Ctrl+C, then start again)

---

**That's it! Your admin face will now work on the new laptop!** 🎉
