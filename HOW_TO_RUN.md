# How to Run This Application on Another PC (Windows)

## 📋 Quick Start Guide

Follow these simple steps to set up and run the Multi-Factor Authentication System on a new Windows PC.

---

## Step 1: Copy the Project Folder

1. Copy the entire project folder (`Multi-Factor-Authenticaton-system-main`) to the new PC
2. You can use:
   - USB drive
   - Network share
   - Cloud storage (Google Drive, OneDrive, etc.)
   - External hard drive

---

## Step 2: Prerequisites Check

Before running the setup, make sure the new PC has:

### Required Software:

1. **Node.js** (Version 18.0 or higher)
   - Download from: https://nodejs.org/
   - Install the **LTS version**
   - During installation, **check "Add to PATH"**

2. **MongoDB** (Version 6.0 or higher)
   - Download from: https://www.mongodb.com/try/download/community
   - Install MongoDB Community Server
   - During installation, **check "Install MongoDB as a Service"**
   - MongoDB will run automatically on port 27017

3. **Python** (Version 3.7 or higher) - **For password hashing service**
   - Download from: https://www.python.org/downloads/
   - During installation, **check "Add Python to PATH"**

4. **Webcam** (Built-in or external)
   - Required for face recognition features

---

## Step 3: Run the Setup Script

### Method 1: Double-Click (Easiest)

1. Navigate to the project folder on the new PC
2. **Double-click** on `setup.bat`
3. A black command window will open
4. Wait for the setup to complete (takes 3-5 minutes)
5. The window will show "Setup Complete!" when done

### Method 2: Right-Click and Run

1. Navigate to the project folder
2. **Right-click** on `setup.bat`
3. Select **"Run as administrator"** (recommended)
4. Wait for setup to complete

### Method 3: From PowerShell/Command Prompt

1. Open **PowerShell** or **Command Prompt**
2. Navigate to the project folder:
   ```powershell
   cd C:\path\to\Multi-Factor-Authenticaton-system-main
   ```
3. Run the setup script:
   ```powershell
   .\setup.bat
   ```
4. Wait for setup to complete

---

## Step 4: What the Setup Script Does

The `setup.bat` script automatically:

✅ Checks if Node.js is installed  
✅ Checks if npm is installed  
✅ Checks if Python is installed  
✅ Installs Python dependencies (bcrypt)  
✅ Installs all Node.js dependencies (root, server, client)  
✅ Creates environment files (`.env`)  
✅ Sets up the project structure  

**Note:** If Python is not installed, the script will show a warning but continue. The system will use Node.js fallback for hashing.

---

## Step 5: Create Admin Account

After setup is complete:

1. Open **PowerShell** or **Command Prompt**
2. Navigate to the server folder:
   ```powershell
   cd server
   ```
3. Run the admin creation script:
   ```powershell
   node scripts/createAdmin.js
   ```
4. You should see: "Admin user created successfully!"

**Admin Credentials:**
- Email: `admin@mfa.com`
- Password: `Admin@123`

### ⚠️ Important: Face Training Required

After creating admin account, you'll need to complete face training on first login:
1. Login with admin credentials
2. Verify OTP (sent to email)
3. Complete face training (5 face captures)
4. Then you can access admin dashboard

**If admin face data exists from another PC and doesn't match:**
- Run: `node scripts/resetAdminFace.js` to reset face data
- Then login and retrain face

---

## Step 6: Start MongoDB (If Not Running)

1. Press `Win + R` to open Run dialog
2. Type: `services.msc` and press Enter
3. Find **"MongoDB"** in the services list
4. If it's not running, right-click → **Start**

---

## Step 7: Run the Application

You need to open **TWO terminals** (PowerShell or Command Prompt):

### Terminal 1 - Backend Server

1. Open **PowerShell** or **Command Prompt**
2. Navigate to the project folder:
   ```powershell
   cd C:\path\to\Multi-Factor-Authenticaton-system-main\server
   ```
3. Start the backend:
   ```powershell
   npm run dev
   ```
4. Wait for:
   ```
   🚀 Server running on port 5000
   ✅ Connected to MongoDB
   ✅ Email service is ready to send messages
   ```

### Terminal 2 - Frontend Server

1. Open **another PowerShell** or **Command Prompt** window
2. Navigate to the client folder:
   ```powershell
   cd C:\path\to\Multi-Factor-Authenticaton-system-main\client
   ```
3. Start the frontend:
   ```powershell
   npm run dev
   ```
4. Wait for:
   ```
   VITE v4.x.x  ready in xxx ms
   ➜  Local:   http://localhost:5173/
   ```

---

## Step 8: Access the Application

1. Open your web browser (Chrome, Edge, or Firefox)
2. Go to: **http://localhost:5173**
3. You should see the login page

---

## Step 9: First Login

1. Use the admin credentials:
   - Email: `admin@mfa.com`
   - Password: `Admin@123`
2. Complete the authentication steps:
   - Enter email and password
   - Verify OTP (sent to email)
   - Complete face training (if first time)
3. You'll be redirected to the admin dashboard

---

## 🔧 Troubleshooting

### Problem: "Node.js is not installed"
**Solution:** Install Node.js from https://nodejs.org/ (LTS version)

### Problem: "Python is not installed"
**Solution:** 
- Install Python from https://www.python.org/downloads/
- Or continue without Python (system will use Node.js fallback)

### Problem: "MongoDB connection error"
**Solution:** 
1. Check if MongoDB service is running:
   - Press `Win + R` → type `services.msc` → Enter
   - Find "MongoDB" → Right-click → Start
2. Or install MongoDB if not installed

### Problem: "Port 5000 already in use"
**Solution:** 
1. Find the process using port 5000:
   ```powershell
   netstat -ano | findstr :5000
   ```
2. Kill the process:
   ```powershell
   taskkill /PID <PID_NUMBER> /F
   ```

### Problem: "Port 5173 already in use"
**Solution:** Vite will automatically use the next available port (5174, 5175, etc.)

### Problem: "npm install fails"
**Solution:** 
1. Clear npm cache:
   ```powershell
   npm cache clean --force
   ```
2. Run setup.bat again

### Problem: "Python dependencies installation fails"
**Solution:** 
1. Install Python manually
2. Install dependencies manually:
   ```powershell
   cd server\utils
   pip install -r requirements.txt
   ```

### Problem: "setup.bat won't run"
**Solution:** 
1. Right-click `setup.bat` → Properties
2. Check "Unblock" if present
3. Try running as Administrator

---

## 📝 Important Notes

- **Keep both terminals open** while using the application
- **MongoDB must be running** before starting the backend
- **First-time users** need to complete face training
- **Admin account** is created once using the script
- **Python is optional** but recommended for enhanced security

---

## 🎉 Success!

If you see the login page at `http://localhost:5173`, everything is working correctly!

**Next Steps:**
1. Register new users from the login page
2. Users will complete face training on first login
3. Admin can manage users from the admin panel
4. All login activities are logged and visible to admin

---

## 📞 Need Help?

If you encounter any issues:
1. Check the troubleshooting section above
2. Verify all prerequisites are installed
3. Make sure MongoDB service is running
4. Check both terminal windows for error messages

---

**That's it! Your Multi-Factor Authentication System is now running on the new PC!** 🚀

