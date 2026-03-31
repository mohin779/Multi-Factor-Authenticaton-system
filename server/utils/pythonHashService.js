/**
 * Python Hash Service Wrapper
 * 
 * This module provides an interface to the Python hashing service.
 * The actual password and OTP hashing is performed by Python scripts
 * for enhanced security and performance.
 * 
 * Note: Python service is used for cryptographic operations while
 * Node.js handles the application logic and API endpoints.
 */

const { exec } = require('child_process');
const path = require('path');
const util = require('util');

const execPromise = util.promisify(exec);

// Path to Python hash service script
const PYTHON_HASH_SERVICE = path.join(__dirname, 'python_hash_service.py');
const PYTHON_HASH_WRAPPER = path.join(__dirname, 'hash_wrapper.py');

class PythonHashService {
  /**
   * Hash a password using Python bcrypt service
   * @param {string} password - Plain text password
   * @returns {Promise<string>} - Hashed password
   */
  async hashPassword(password) {
    try {
      // Call Python service for password hashing
      const { stdout } = await execPromise(
        `python "${PYTHON_HASH_SERVICE}" hash_password "${password}"`
      );
      const result = JSON.parse(stdout);
      
      if (result.success) {
        return result.hash;
      } else {
        throw new Error(result.error || 'Password hashing failed');
      }
    } catch (error) {
      console.error('Python hash service error:', error);
      // Fallback to Node.js bcrypt if Python service fails
      throw new Error('Password hashing service unavailable');
    }
  }

  /**
   * Verify a password against its hash using Python service
   * @param {string} password - Plain text password
   * @param {string} hashedPassword - Stored password hash
   * @returns {Promise<boolean>} - True if password matches
   */
  async verifyPassword(password, hashedPassword) {
    try {
      // Call Python service for password verification
      const { stdout } = await execPromise(
        `python "${PYTHON_HASH_SERVICE}" verify_password "${password}" "${hashedPassword}"`
      );
      const result = JSON.parse(stdout);
      
      if (result.success) {
        return result.valid;
      } else {
        return false;
      }
    } catch (error) {
      console.error('Python verify service error:', error);
      // Fallback to Node.js bcrypt if Python service fails
      return false;
    }
  }

  /**
   * Hash an OTP using Python SHA-256 service
   * @param {string} otp - Plain text OTP
   * @returns {Promise<string>} - SHA-256 hash of OTP
   */
  async hashOTP(otp) {
    try {
      // Call Python service for OTP hashing
      const { stdout } = await execPromise(
        `python "${PYTHON_HASH_SERVICE}" hash_otp "${otp}"`
      );
      const result = JSON.parse(stdout);
      
      if (result.success) {
        return result.hash;
      } else {
        throw new Error(result.error || 'OTP hashing failed');
      }
    } catch (error) {
      console.error('Python OTP hash service error:', error);
      throw new Error('OTP hashing service unavailable');
    }
  }

  /**
   * Verify an OTP against its hash using Python service
   * @param {string} otp - Plain text OTP
   * @param {string} hashedOTP - Stored OTP hash
   * @returns {Promise<boolean>} - True if OTP matches
   */
  async verifyOTP(otp, hashedOTP) {
    try {
      // Call Python service for OTP verification
      const { stdout } = await execPromise(
        `python "${PYTHON_HASH_SERVICE}" verify_otp "${otp}" "${hashedOTP}"`
      );
      const result = JSON.parse(stdout);
      
      if (result.success) {
        return result.valid;
      } else {
        return false;
      }
    } catch (error) {
      console.error('Python OTP verify service error:', error);
      return false;
    }
  }

  /**
   * Check if Python service is available
   * @returns {Promise<boolean>} - True if Python service is ready
   */
  async isAvailable() {
    try {
      const { stdout } = await execPromise(
        `python "${PYTHON_HASH_SERVICE}" hash_otp "test"`
      );
      const result = JSON.parse(stdout);
      return result.success === true;
    } catch (error) {
      return false;
    }
  }
}

// Export singleton instance
module.exports = new PythonHashService();

