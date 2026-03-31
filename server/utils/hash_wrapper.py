#!/usr/bin/env python3
"""
Hash Wrapper Service
Provides a unified interface for all hashing operations
Used by the authentication system for secure password and OTP handling
"""

import sys
import json
from python_hash_service import PasswordHashService

class HashWrapper:
    """Wrapper class for hash operations"""
    
    def __init__(self):
        self.hash_service = PasswordHashService()
    
    def process_request(self, request_data):
        """
        Process a hashing request from Node.js backend
        
        Args:
            request_data (dict): Request containing action and data
            
        Returns:
            dict: Response with result or error
        """
        try:
            action = request_data.get('action')
            data = request_data.get('data', {})
            
            if action == 'hash_password':
                password = data.get('password')
                if not password:
                    return {"success": False, "error": "Password required"}
                hashed = self.hash_service.hash_password(password)
                return {"success": True, "hash": hashed}
            
            elif action == 'verify_password':
                password = data.get('password')
                hashed = data.get('hashed')
                if not password or not hashed:
                    return {"success": False, "error": "Password and hash required"}
                is_valid = self.hash_service.verify_password(password, hashed)
                return {"success": True, "valid": is_valid}
            
            elif action == 'hash_otp':
                otp = data.get('otp')
                if not otp:
                    return {"success": False, "error": "OTP required"}
                hashed = self.hash_service.hash_otp(otp)
                return {"success": True, "hash": hashed}
            
            elif action == 'verify_otp':
                otp = data.get('otp')
                hashed = data.get('hashed')
                if not otp or not hashed:
                    return {"success": False, "error": "OTP and hash required"}
                is_valid = self.hash_service.verify_otp(otp, hashed)
                return {"success": True, "valid": is_valid}
            
            else:
                return {"success": False, "error": f"Unknown action: {action}"}
                
        except Exception as e:
            return {"success": False, "error": str(e)}


def main():
    """Main entry point for hash wrapper service"""
    if len(sys.argv) < 2:
        print(json.dumps({"success": False, "error": "No request data provided"}))
        sys.exit(1)
    
    try:
        request_data = json.loads(sys.argv[1])
        wrapper = HashWrapper()
        response = wrapper.process_request(request_data)
        print(json.dumps(response))
    except json.JSONDecodeError:
        print(json.dumps({"success": False, "error": "Invalid JSON"}))
        sys.exit(1)
    except Exception as e:
        print(json.dumps({"success": False, "error": str(e)}))
        sys.exit(1)


if __name__ == "__main__":
    main()

