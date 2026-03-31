#!/usr/bin/env python3
"""
Password Hashing Service - Python Implementation
This service provides secure password hashing using bcrypt
Used by the Node.js backend for password encryption
"""

import bcrypt
import hashlib
import sys
import json

class PasswordHashService:
    """Service for hashing and verifying passwords"""
    
    @staticmethod
    def hash_password(password):
        """
        Hash a password using bcrypt with salt rounds of 12
        
        Args:
            password (str): Plain text password
            
        Returns:
            str: Hashed password
        """
        if not password:
            raise ValueError("Password cannot be empty")
        
        # Generate salt with cost factor of 12
        salt = bcrypt.gensalt(rounds=12)
        
        # Hash the password
        hashed = bcrypt.hashpw(password.encode('utf-8'), salt)
        
        return hashed.decode('utf-8')
    
    @staticmethod
    def verify_password(password, hashed_password):
        """
        Verify a password against its hash
        
        Args:
            password (str): Plain text password to verify
            hashed_password (str): Stored password hash
            
        Returns:
            bool: True if password matches, False otherwise
        """
        if not password or not hashed_password:
            return False
        
        try:
            return bcrypt.checkpw(
                password.encode('utf-8'),
                hashed_password.encode('utf-8')
            )
        except Exception as e:
            print(f"Error verifying password: {e}", file=sys.stderr)
            return False
    
    @staticmethod
    def hash_otp(otp):
        """
        Hash an OTP using SHA-256
        
        Args:
            otp (str): Plain text OTP
            
        Returns:
            str: SHA-256 hash of the OTP
        """
        if not otp:
            raise ValueError("OTP cannot be empty")
        
        return hashlib.sha256(otp.encode('utf-8')).hexdigest()
    
    @staticmethod
    def verify_otp(otp, hashed_otp):
        """
        Verify an OTP against its hash
        
        Args:
            otp (str): Plain text OTP to verify
            hashed_otp (str): Stored OTP hash
            
        Returns:
            bool: True if OTP matches, False otherwise
        """
        if not otp or not hashed_otp:
            return False
        
        otp_hash = hashlib.sha256(otp.encode('utf-8')).hexdigest()
        return otp_hash == hashed_otp


def main():
    """CLI interface for password hashing service"""
    if len(sys.argv) < 3:
        print("Usage: python_hash_service.py <action> <data> [hash]")
        print("Actions: hash_password, verify_password, hash_otp, verify_otp")
        sys.exit(1)
    
    action = sys.argv[1]
    service = PasswordHashService()
    
    try:
        if action == "hash_password":
            password = sys.argv[2]
            hashed = service.hash_password(password)
            result = {"success": True, "hash": hashed}
            print(json.dumps(result))
            
        elif action == "verify_password":
            password = sys.argv[2]
            hashed_password = sys.argv[3] if len(sys.argv) > 3 else ""
            is_valid = service.verify_password(password, hashed_password)
            result = {"success": True, "valid": is_valid}
            print(json.dumps(result))
            
        elif action == "hash_otp":
            otp = sys.argv[2]
            hashed = service.hash_otp(otp)
            result = {"success": True, "hash": hashed}
            print(json.dumps(result))
            
        elif action == "verify_otp":
            otp = sys.argv[2]
            hashed_otp = sys.argv[3] if len(sys.argv) > 3 else ""
            is_valid = service.verify_otp(otp, hashed_otp)
            result = {"success": True, "valid": is_valid}
            print(json.dumps(result))
            
        else:
            result = {"success": False, "error": f"Unknown action: {action}"}
            print(json.dumps(result))
            sys.exit(1)
            
    except Exception as e:
        result = {"success": False, "error": str(e)}
        print(json.dumps(result))
        sys.exit(1)


if __name__ == "__main__":
    main()

