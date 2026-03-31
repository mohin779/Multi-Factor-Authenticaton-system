@echo off
echo ========================================
echo Multi-Factor Authentication System
echo Automated Setup Script
echo ========================================
echo.

REM Check if Node.js is installed
echo [1/5] Checking Node.js installation...
node --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Node.js is not installed!
    echo Please install Node.js from https://nodejs.org/
    echo Minimum version required: 18.0.0
    pause
    exit /b 1
)
echo ✓ Node.js is installed
node --version
echo.

REM Check if npm is installed
echo [2/6] Checking npm installation...
npm --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: npm is not installed!
    pause
    exit /b 1
)
echo ✓ npm is installed
npm --version
echo.

REM Check if Python is installed
echo [3/6] Checking Python installation...
python --version >nul 2>&1
if errorlevel 1 (
    echo WARNING: Python is not installed!
    echo Python is required for password and OTP hashing service
    echo Please install Python 3.7+ from https://www.python.org/
    echo The system will use Node.js fallback, but Python is recommended
    echo.
) else (
    echo ✓ Python is installed
    python --version
    echo.
    REM Install Python dependencies for hash service
    echo Installing Python dependencies for hash service...
    cd server\utils
    pip install -r requirements.txt >nul 2>&1
    if errorlevel 1 (
        echo WARNING: Failed to install Python dependencies
        echo You may need to install manually: pip install -r server\utils\requirements.txt
    ) else (
        echo ✓ Python dependencies installed
    )
    cd ..\..
    echo.
)

REM Install root dependencies
echo [4/6] Installing root dependencies...
call npm install
if errorlevel 1 (
    echo ERROR: Failed to install root dependencies
    pause
    exit /b 1
)
echo ✓ Root dependencies installed
echo.

REM Install server dependencies
echo [5/6] Installing server dependencies...
cd server
call npm install
if errorlevel 1 (
    echo ERROR: Failed to install server dependencies
    cd ..
    pause
    exit /b 1
)
cd ..
echo ✓ Server dependencies installed
echo.

REM Install client dependencies
echo [6/6] Installing client dependencies...
cd client
call npm install
if errorlevel 1 (
    echo ERROR: Failed to install client dependencies
    cd ..
    pause
    exit /b 1
)
cd ..
echo ✓ Client dependencies installed
echo.

REM Create server .env file if it doesn't exist
echo [7/7] Setting up environment files...
if not exist "server\.env" (
    if exist "server\env.example" (
        copy "server\env.example" "server\.env" >nul
        echo ✓ Created server\.env from template
    ) else (
        echo Creating server\.env with default values...
        (
            echo PORT=5000
            echo NODE_ENV=development
            echo.
            echo MONGODB_URI=mongodb://localhost:27017/mfa_system
            echo.
            echo JWT_SECRET=default_jwt_secret_change_in_production_123456789
            echo JWT_EXPIRE=7d
            echo.
            echo EMAIL_USER=bitmca4@gmail.com
            echo EMAIL_PASS=dnmp pahf cyhy tdod
            echo EMAIL_HOST=smtp.gmail.com
            echo EMAIL_PORT=587
            echo.
            echo CLIENT_URL=http://localhost:5173
            echo.
            echo RATE_LIMIT_WINDOW_MS=900000
            echo RATE_LIMIT_MAX_REQUESTS=100
        ) > "server\.env"
        echo ✓ Created server\.env with default values
    )
) else (
    echo ✓ server\.env already exists
)

REM Create client .env file if it doesn't exist
if not exist "client\.env" (
    if exist "client\env.example" (
        copy "client\env.example" "client\.env" >nul
        echo ✓ Created client\.env from template
    ) else (
        (
            echo VITE_API_URL=http://localhost:5000/api
        ) > "client\.env"
        echo ✓ Created client\.env with default values
    )
) else (
    echo ✓ client\.env already exists
)
echo.

echo ========================================
echo Setup Complete!
echo ========================================
echo.
echo Next Steps:
echo 1. Make sure MongoDB is running
echo 2. Create admin account: cd server ^&^& node scripts/createAdmin.js
echo 3. Open TWO terminals:
echo    - Terminal 1: cd server ^&^& npm run dev
echo    - Terminal 2: cd client ^&^& npm run dev
echo 4. Open browser: http://localhost:5173
echo.
echo Admin Login:
echo - Email: admin@mfa.com
echo - Password: Admin@123
echo.
pause

