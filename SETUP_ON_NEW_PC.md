# 🚀 Complete Guide: Running This Project on Another PC

This guide will walk you through setting up and running the Multi-Factor Authentication System on a completely new PC from scratch.

---

## 📋 Table of Contents

1. [Prerequisites](#prerequisites)
2. [Step 1: Copy Project Files](#step-1-copy-project-files)
3. [Step 2: Install Required Software](#step-2-install-required-software)
4. [Step 3: Run Setup Script](#step-3-run-setup-script)
5. [Step 4: Configure Environment](#step-4-configure-environment)
6. [Step 5: Start MongoDB](#step-5-start-mongodb)
7. [Step 6: Create Admin Account](#step-6-create-admin-account)
8. [Step 7: Start the Application](#step-7-start-the-application)
9. [Step 8: Access and Use](#step-8-access-and-use)
10. [Troubleshooting](#troubleshooting)
11. [Quick Reference](#quick-reference)

---

## ✅ Prerequisites

Before starting, ensure you have:

- **Windows PC** (Windows 10/11 recommended)
- **Internet connection** (for downloading dependencies)
- **Administrator access** (for installing software)
- **Webcam** (built-in or external, for face recognition)
- **Email account** (Gmail recommended, for OTP emails)

---

## 📁 Step 1: Copy Project Files

### Option A: Using USB Drive or External Hard Drive

1. **On the original PC:**
   - Copy the entire project folder: `Multi-Factor-Authenticaton-system-main`
   - Paste to USB drive or external hard drive

2. **On the new PC:**
   - Connect the USB drive or external hard drive
   - Copy the project folder to a location like:
     - `C:\Users\YourUsername\Desktop\Multi-Factor-Authenticaton-system-main`
     - Or `C:\Projects\Multi-Factor-Authenticaton-system-main`

### Option B: Using Cloud Storage (Google Drive, OneDrive, etc.)

1. **On the original PC:**
   - Upload the project folder to Google Drive, OneDrive, or Dropbox
   - Wait for upload to complete

2. **On the new PC:**
   - Download the project folder from cloud storage
   - Extract if it's in a ZIP file
   - Place in a convenient location

### Option C: Using Network Share

1. **On the original PC:**
   - Share the project folder on the network
   - Note the network path

2. **On the new PC:**
   - Access the network share
   - Copy the project folder to local drive

**Important:** Make sure to copy the **entire folder** including:
- `client/` folder
- `server/` folder
- `package.json` files
- `setup.bat` file
- All other files and folders

---

## 💻 Step 2: Install Required Software

Install these software packages **in order**:

### 2.1 Install Node.js (Required)

1. **Download Node.js:**
   - Go to: https://nodejs.org/
   - Download the **LTS version** (Long Term Support)
   - Choose Windows Installer (.msi)

2. **Install Node.js:**
   - Double-click the downloaded `.msi` file
   - Click "Next" through the installation wizard
   - **IMPORTANT:** Check "Automatically install the necessary tools" if prompted
   - Click "Install"
   - Wait for installation to complete
   - Click "Finish"

3. **Verify Installation:**
   - Open **PowerShell** or **Command Prompt**
   - Run:
     ```powershell
     node --version
     ```
   - Should show: `v18.x.x` or higher
   - Run:
     ```powershell
     npm --version
     ```
   - Should show: `9.x.x` or higher

**If Node.js is not found:**
- Restart your computer
- Or manually add Node.js to PATH (usually done automatically)

---

### 2.2 Install MongoDB (Required)

1. **Download MongoDB:**
   - Go to: https://www.mongodb.com/try/download/community
   - Select:
     - Version: Latest (6.0+)
     - Platform: Windows
     - Package: MSI
   - Click "Download"

2. **Install MongoDB:**
   - Double-click the downloaded `.msi` file
   - Click "Next"
   - **IMPORTANT:** Check "Install MongoDB as a Service"
   - **IMPORTANT:** Check "Run service as Network Service user"
   - Click "Next"
   - **IMPORTANT:** Check "Install MongoDB Compass" (GUI tool, optional but helpful)
   - Click "Next" → "Install"
   - Wait for installation (may take 5-10 minutes)
   - Click "Finish"

3. **Verify MongoDB Installation:**
   - Press `Win + R`
   - Type: `services.msc` and press Enter
   - Look for **"MongoDB"** in the services list
   - Status should be **"Running"** (if not, right-click → Start)

4. **Test MongoDB Connection:**
   - Open **PowerShell**
   - Run:
     ```powershell
     mongosh
     ```
   - Should connect and show MongoDB shell prompt
   - Type `exit` and press Enter to exit

**If MongoDB service is not running:**
- Open Services (`Win + R` → `services.msc`)
- Find "MongoDB"
- Right-click → Start
- Set Startup type to "Automatic" (right-click → Properties)

---

### 2.3 Install Python (Optional but Recommended)

**Note:** Python is used for enhanced password hashing. The system will work without it, but Python is recommended for better security.

1. **Download Python:**
   - Go to: https://www.python.org/downloads/
   - Download **Python 3.11** or latest version
   - Choose Windows installer (64-bit)

2. **Install Python:**
   - Double-click the downloaded installer
   - **IMPORTANT:** Check "Add Python to PATH" at the bottom
   - Click "Install Now"
   - Wait for installation
   - Click "Close"

3. **Verify Python Installation:**
   - Open **PowerShell**
   - Run:
     ```powershell
     python --version
     ```
   - Should show: `Python 3.x.x`

**If Python is not found:**
- Restart your computer
- Or reinstall Python with "Add to PATH" checked

---

## 🔧 Step 3: Run Setup Script

The `setup.bat` script will automatically install all dependencies and configure the project.

### Method 1: Double-Click (Easiest)

1. Navigate to the project folder
2. **Double-click** `setup.bat`
3. A black command window will open
4. Wait for setup to complete (3-5 minutes)
5. You'll see "Setup Complete!" when done

### Method 2: Run as Administrator (Recommended)

1. Navigate to the project folder
2. **Right-click** on `setup.bat`
3. Select **"Run as administrator"**
4. Click "Yes" if prompted by User Account Control
5. Wait for setup to complete

### Method 3: From PowerShell

1. Open **PowerShell** as Administrator
2. Navigate to project folder:
   ```powershell
   cd C:\path\to\Multi-Factor-Authenticaton-system-main
   ```
3. Run:
   ```powershell
   .\setup.bat
   ```
4. Wait for setup to complete

### What the Setup Script Does:

✅ Checks Node.js installation  
✅ Checks npm installation  
✅ Checks Python installation (optional)  
✅ Installs Python dependencies (bcrypt)  
✅ Installs root Node.js dependencies  
✅ Installs server Node.js dependencies  
✅ Installs client Node.js dependencies  
✅ Creates `.env` files with default configuration  

**Expected Output:**
```
========================================
Multi-Factor Authentication System
Automated Setup Script
========================================

[1/5] Checking Node.js installation...
✓ Node.js is installed
v18.x.x

[2/6] Checking npm installation...
✓ npm is installed
9.x.x

[3/6] Checking Python installation...
✓ Python is installed
Python 3.x.x
Installing Python dependencies...
✓ Python dependencies installed

[4/6] Installing root dependencies...
✓ Root dependencies installed

[5/6] Installing server dependencies...
✓ Server dependencies installed

[6/6] Installing client dependencies...
✓ Client dependencies installed

[7/7] Setting up environment files...
✓ Created server\.env with default values
✓ Created client\.env with default values

========================================
Setup Complete!
========================================
```

**If setup fails:**
- Check the error message
- See [Troubleshooting](#troubleshooting) section
- Make sure all prerequisites are installed
- Try running as Administrator

---

## ⚙️ Step 4: Configure Environment

The setup script creates `.env` files, but you may need to customize them.

### 4.1 Server Configuration (`server/.env`)

1. Navigate to: `server/.env`
2. Open with Notepad or any text editor
3. Verify or update these settings:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Database (usually no change needed)
MONGODB_URI=mongodb://localhost:27017/mfa_system

# JWT Secret (change in production!)
JWT_SECRET=default_jwt_secret_change_in_production_123456789
JWT_EXPIRE=7d

# Email Configuration (for OTP)
EMAIL_USER=bitmca4@gmail.com
EMAIL_PASS=dnmp pahf cyhy tdod
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587

# Frontend URL (usually no change needed)
CLIENT_URL=http://localhost:5173

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

**Important Notes:**
- **MongoDB URI:** Usually `mongodb://localhost:27017/mfa_system` (no change needed)
- **Email:** If using different Gmail account, update `EMAIL_USER` and `EMAIL_PASS`
- **JWT_SECRET:** Change this in production for security

### 4.2 Client Configuration (`client/.env`)

Usually no changes needed. Default:
```env
VITE_API_URL=http://localhost:5000/api
```

---

## 🗄️ Step 5: Start MongoDB

MongoDB should be running as a Windows service, but verify:

### Check MongoDB Status

1. Press `Win + R`
2. Type: `services.msc` and press Enter
3. Find **"MongoDB"** in the list
4. Check the **Status** column:
   - ✅ **Running** = Good, continue to next step
   - ❌ **Stopped** = Right-click → **Start**

### Start MongoDB Manually (If Service Not Running)

1. Open **PowerShell** as Administrator
2. Run:
   ```powershell
   net start MongoDB
   ```

### Alternative: Start MongoDB Manually (If Not Installed as Service)

1. Open **PowerShell**
2. Run:
   ```powershell
   mongod --dbpath C:\data\db
   ```
   (Keep this window open while using the application)

**Note:** If `C:\data\db` doesn't exist, create it first:
```powershell
mkdir C:\data\db
```

---

## 👤 Step 6: Create Admin Account

Before you can login, you need to create an admin account.

1. **Open PowerShell** or **Command Prompt**

2. **Navigate to server folder:**
   ```powershell
   cd C:\path\to\Multi-Factor-Authenticaton-system-main\server
   ```

3. **Run admin creation script:**
   ```powershell
   node scripts/createAdmin.js
   ```

4. **Expected Output:**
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

**Admin Credentials:**
- **Email:** `admin@mfa.com`
- **Password:** `Admin@123`

**If you see "Admin user already exists!":**
- That's okay if you're migrating from another PC
- You can still use the same credentials
- If face data doesn't match, see [Reset Admin Face](#reset-admin-face)

---

## 🚀 Step 7: Start the Application

You need **TWO terminal windows** running simultaneously.

### Terminal 1: Backend Server

1. **Open PowerShell** or **Command Prompt**

2. **Navigate to server folder:**
   ```powershell
   cd C:\path\to\Multi-Factor-Authenticaton-system-main\server
   ```

3. **Start backend:**
   ```powershell
   npm run dev
   ```

4. **Wait for these messages:**
   ```
   🚀 Server running on port 5000
   ✅ Connected to MongoDB
   ✅ Email service is ready to send messages
   ```

5. **Keep this window open!** Don't close it.

**If you see errors:**
- "MongoDB connection error" → Check Step 5 (MongoDB must be running)
- "Port 5000 already in use" → See [Troubleshooting](#troubleshooting)

---

### Terminal 2: Frontend Server

1. **Open ANOTHER PowerShell** or **Command Prompt** window

2. **Navigate to client folder:**
   ```powershell
   cd C:\path\to\Multi-Factor-Authenticaton-system-main\client
   ```

3. **Start frontend:**
   ```powershell
   npm run dev
   ```

4. **Wait for these messages:**
   ```
   VITE v4.x.x  ready in xxx ms

   ➜  Local:   http://localhost:5173/
   ➜  Network: use --host to expose
   ```

5. **Keep this window open too!** Don't close it.

**Note:** Both terminals must stay open while using the application.

---

## 🌐 Step 8: Access and Use

### 8.1 Open the Application

1. **Open your web browser** (Chrome, Edge, or Firefox recommended)

2. **Go to:** `http://localhost:5173`

3. **You should see:** The login page

### 8.2 First Login (Admin)

1. **Enter admin credentials:**
   - Email: `admin@mfa.com`
   - Password: `Admin@123`
   - Click "Sign In"

2. **Complete OTP Verification:**
   - Check your email (the one configured in `server/.env`)
   - Enter the 6-digit OTP code
   - Click "Verify"

3. **Complete Face Training (First Time Only):**
   - Allow camera access when prompted
   - Follow instructions to capture 5 face images:
     - Front view
     - Slight left
     - Slight right
     - Slight up
     - Natural pose
   - Wait for "Training Complete!" message

4. **Access Admin Dashboard:**
   - You'll be redirected to the admin dashboard
   - You can now manage users, view logs, and access all admin features

### 8.3 Register New Users

1. **From login page:** Click "Sign Up" or "Register"

2. **Enter user details:**
   - Name
   - Email
   - Password (must have: 6+ chars, uppercase, lowercase, number)
   - Example: `Test@123`

3. **Complete registration:**
   - Face training (5 captures)
   - Email verification

### 8.4 User Login Flow

1. **Email + Password** → Enter credentials
2. **Face Verification** → Look at camera, allow face recognition
3. **OTP (New Devices Only)** → Enter code from email
4. **Dashboard Access** → Redirected to user or admin dashboard

---

## 🔧 Troubleshooting

### Problem: "Node.js is not installed" or "node: command not found"

**Solution:**
1. Install Node.js from https://nodejs.org/
2. Restart your computer after installation
3. Verify: `node --version` in PowerShell

---

### Problem: "MongoDB connection error" or "ECONNREFUSED"

**Solution:**
1. **Check MongoDB service:**
   - Press `Win + R` → `services.msc` → Enter
   - Find "MongoDB" → Right-click → Start

2. **Test MongoDB connection:**
   ```powershell
   mongosh
   ```
   Should connect successfully

3. **Check MongoDB URI in `server/.env`:**
   ```
   MONGODB_URI=mongodb://localhost:27017/mfa_system
   ```

---

### Problem: "Port 5000 already in use"

**Solution:**
1. **Find what's using port 5000:**
   ```powershell
   netstat -ano | findstr :5000
   ```
   Note the PID (Process ID) number

2. **Kill the process:**
   ```powershell
   taskkill /PID <PID_NUMBER> /F
   ```
   Replace `<PID_NUMBER>` with the actual number

3. **Or change port in `server/.env`:**
   ```
   PORT=5001
   ```
   (Then update `client/.env` API URL accordingly)

---

### Problem: "Port 5173 already in use"

**Solution:**
- Vite will automatically use the next available port (5174, 5175, etc.)
- Check the terminal output for the actual port
- Or manually set port in `client/vite.config.js`

---

### Problem: "npm install fails" or "npm ERR!"

**Solution:**
1. **Clear npm cache:**
   ```powershell
   npm cache clean --force
   ```

2. **Delete node_modules and package-lock.json:**
   ```powershell
   # In project root
   Remove-Item -Recurse -Force node_modules
   Remove-Item package-lock.json
   
   # In server folder
   cd server
   Remove-Item -Recurse -Force node_modules
   Remove-Item package-lock.json
   cd ..
   
   # In client folder
   cd client
   Remove-Item -Recurse -Force node_modules
   Remove-Item package-lock.json
   cd ..
   ```

3. **Run setup.bat again**

4. **Or install manually:**
   ```powershell
   npm install
   cd server && npm install && cd ..
   cd client && npm install && cd ..
   ```

---

### Problem: "Python dependencies installation fails"

**Solution:**
1. **Install Python manually** (if not installed)
   - Download from https://www.python.org/downloads/
   - Check "Add Python to PATH"

2. **Install dependencies manually:**
   ```powershell
   cd server\utils
   pip install -r requirements.txt
   cd ..\..
   ```

3. **Or continue without Python** (system will use Node.js fallback)

---

### Problem: "setup.bat won't run" or "Access Denied"

**Solution:**
1. **Right-click `setup.bat`** → Properties
2. **Check "Unblock"** if present
3. **Run as Administrator:**
   - Right-click → "Run as administrator"
   - Click "Yes" if prompted

---

### Problem: "Admin user already exists!" but can't login

**Solution:**
1. **Delete existing admin from MongoDB:**
   ```powershell
   mongosh
   use mfa_system
   db.users.deleteOne({email: "admin@mfa.com"})
   exit
   ```

2. **Recreate admin:**
   ```powershell
   cd server
   node scripts/createAdmin.js
   ```

---

### Problem: "Face not detected" or "Camera not working"

**Solution:**
1. **Check camera permissions:**
   - Windows Settings → Privacy → Camera
   - Allow apps to access camera

2. **Check browser permissions:**
   - Browser Settings → Site Settings → Camera
   - Allow camera access for `localhost:5173`

3. **Test camera in another app** (to verify hardware works)

4. **Try different browser** (Chrome recommended)

---

### Problem: "Invalid credentials" on login

**Solution:**
1. **Verify credentials:**
   - Email: `admin@mfa.com` (exact, lowercase)
   - Password: `Admin@123` (capital A, @ symbol, 123)

2. **Check admin exists in MongoDB:**
   ```powershell
   mongosh
   use mfa_system
   db.users.findOne({email: "admin@mfa.com"})
   exit
   ```

3. **Recreate admin if needed:**
   ```powershell
   cd server
   node scripts/createAdmin.js
   ```

---

### Problem: "OTP email not received"

**Solution:**
1. **Check email configuration in `server/.env`:**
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

### Problem: "Face recognition not matching" after moving to new PC

**Solution:**
This is expected! Face embeddings are camera/environment-specific.

**Reset admin face data:**
```powershell
cd server
node scripts/resetAdminFace.js
```

Then login and complete face training again.

---

## 📝 Quick Reference

### Essential Commands

```powershell
# Navigate to project
cd C:\path\to\Multi-Factor-Authenticaton-system-main

# Run setup (first time)
.\setup.bat

# Create admin account
cd server
node scripts/createAdmin.js

# Start backend (Terminal 1)
cd server
npm run dev

# Start frontend (Terminal 2)
cd client
npm run dev

# Reset admin face (if needed)
cd server
node scripts/resetAdminFace.js
```

### Important URLs

- **Application:** http://localhost:5173
- **Backend API:** http://localhost:5000/api
- **Admin Panel:** http://localhost:5173/admin
- **MongoDB:** mongodb://localhost:27017/mfa_system

### Admin Credentials

- **Email:** `admin@mfa.com`
- **Password:** `Admin@123`

### File Locations

- **Server Config:** `server/.env`
- **Client Config:** `client/.env`
- **Admin Script:** `server/scripts/createAdmin.js`
- **Reset Face Script:** `server/scripts/resetAdminFace.js`

---

## ✅ Success Checklist

Before considering setup complete, verify:

- [ ] Node.js installed and working (`node --version`)
- [ ] MongoDB installed and running (check Services)
- [ ] Python installed (optional, `python --version`)
- [ ] Setup script completed successfully
- [ ] Admin account created (`node scripts/createAdmin.js`)
- [ ] Backend server running (`npm run dev` in server folder)
- [ ] Frontend server running (`npm run dev` in client folder)
- [ ] Application accessible at http://localhost:5173
- [ ] Can login with admin credentials
- [ ] Face training works (camera access granted)
- [ ] OTP emails are received

---

## 🎉 You're All Set!

If you can:
- ✅ See the login page at http://localhost:5173
- ✅ Login with admin credentials
- ✅ Complete face training
- ✅ Access the admin dashboard

**Then everything is working correctly!**

---

## 📞 Need More Help?

1. **Check existing documentation:**
   - `README.md` - Project overview
   - `HOW_TO_RUN.md` - Basic run instructions
   - `FIRST_TIME_SETUP.md` - First-time setup guide
   - `RESET_ADMIN_FACE.md` - Face reset guide
   - `TECHNOLOGIES_AND_IMPLEMENTATION.md` - Technical details

2. **Check terminal output** for error messages

3. **Verify all prerequisites** are installed correctly

4. **Check MongoDB** is running

5. **Review `.env` files** for correct configuration

---

**Happy coding! 🚀**
