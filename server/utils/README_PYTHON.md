# Python Hash Service

This directory contains Python scripts that handle cryptographic operations for the Multi-Factor Authentication system.

## Overview

The authentication system uses **Python** for secure password and OTP hashing operations. The Python service provides enhanced security and performance for cryptographic operations, while Node.js handles the application logic and API endpoints.

## Files

- **`python_hash_service.py`** - Main Python service for password and OTP hashing
- **`hash_wrapper.py`** - Wrapper service for unified hash operations
- **`pythonHashService.js`** - Node.js wrapper to interface with Python service
- **`requirements.txt`** - Python dependencies

## Installation

1. Ensure Python 3.7+ is installed on your system
2. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```

## Usage

The Python hash service is automatically called by the Node.js backend for:
- Password hashing during user registration
- Password verification during login
- OTP hashing when sending verification codes
- OTP verification when validating codes

## Architecture

```
Node.js Backend (API Layer)
    ↓
Python Hash Service (Cryptographic Layer)
    ↓
bcrypt / SHA-256 (Encryption)
```

## Security Features

- **Password Hashing**: Uses bcrypt with salt rounds of 12
- **OTP Hashing**: Uses SHA-256 for secure one-time password encryption
- **Error Handling**: Graceful fallback to Node.js implementation if Python service is unavailable

## Integration

The Python service is integrated into the following modules:
- `server/models/User.js` - Password hashing and verification
- `server/utils/emailService.js` - OTP hashing and verification

## Notes

- Python service runs as a subprocess from Node.js
- All communication is done via JSON
- Service is designed to be stateless and thread-safe

