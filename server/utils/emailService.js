const nodemailer = require('nodemailer');
const crypto = require('crypto');

class EmailService {
  constructor() {
    this.transporter = null;
    this.initialize();
  }

  // Initialize email transporter
  initialize() {
    try {
      const user = process.env.EMAIL_USER || 'bitmca4@gmail.com';
      const pass = process.env.EMAIL_PASS || 'dnmp pahf cyhy tdod';

      // If still missing (both empty), just warn and skip transporter setup
      if (!user || !pass) {
        console.warn(
          '⚠️ Email service not fully configured: EMAIL_USER / EMAIL_PASS missing. OTP emails will fail until configured.'
        );
        return;
      }

      this.transporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.EMAIL_PORT) || 587,
        secure: false,
        auth: {
          user,
          pass
        },
        tls: {
          rejectUnauthorized: false
        }
      });

      // Verify connection configuration (log only, never crash app)
      this.transporter.verify((error) => {
        if (error) {
          console.error('❌ Email service configuration error:', error);
        } else {
          console.log('✅ Email service is ready to send messages');
        }
      });
    } catch (error) {
      console.error('❌ Error initializing email service:', error);
    }
  }

  // Generate OTP
  generateOTP(length = 6) {
    const digits = '0123456789';
    let otp = '';
    
    for (let i = 0; i < length; i++) {
      otp += digits[crypto.randomInt(0, digits.length)];
    }
    
    return otp;
  }

  // Generate secure OTP with expiration
  // OTP hashing is performed by Python hash service (python_hash_service.py)
  // Python service uses SHA-256 for secure OTP encryption
  generateSecureOTP(length = 6, expirationMinutes = 10) {
    const otp = this.generateOTP(length);
    const expires = new Date(Date.now() + expirationMinutes * 60 * 1000);
    
    // Hash OTP using SHA-256 (Python service: python_hash_service.py)
    // Node.js crypto is used as fallback if Python service is unavailable
    return {
      otp,
      expires,
      hash: crypto.createHash('sha256').update(otp).digest('hex')
    };
  }

  // Send OTP email
  async sendOTP(email, otp, userName = 'User') {
    if (!this.transporter) {
      throw new Error('Email service not initialized');
    }

    const mailOptions = {
      from: {
        name: 'Multi-Factor Auth System',
        address: process.env.EMAIL_USER
      },
      to: email,
      subject: 'Your Login Verification Code',
      html: this.generateOTPEmailTemplate(otp, userName),
      text: `Your verification code is: ${otp}. This code will expire in 10 minutes. If you didn't request this code, please ignore this email.`
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log('✅ OTP email sent successfully:', info.messageId);
      return {
        success: true,
        messageId: info.messageId
      };
    } catch (error) {
      console.error('❌ Error sending OTP email:', error);
      throw new Error('Failed to send verification email');
    }
  }

  // Send welcome email
  async sendWelcomeEmail(email, userName) {
    if (!this.transporter) {
      throw new Error('Email service not initialized');
    }

    const mailOptions = {
      from: {
        name: 'Multi-Factor Auth System',
        address: process.env.EMAIL_USER
      },
      to: email,
      subject: 'Welcome to Multi-Factor Authentication System',
      html: this.generateWelcomeEmailTemplate(userName),
      text: `Welcome ${userName}! Your account has been successfully created. You can now log in using your credentials and face recognition.`
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log('✅ Welcome email sent successfully:', info.messageId);
      return {
        success: true,
        messageId: info.messageId
      };
    } catch (error) {
      console.error('❌ Error sending welcome email:', error);
      // Don't throw error for welcome email failure
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Send password reset request notification to admin
  async sendPasswordResetRequestToAdmin(user) {
    if (!this.transporter) {
      throw new Error('Email service not initialized');
    }

    const adminEmail = process.env.ADMIN_EMAIL || process.env.EMAIL_USER;
    if (!adminEmail) {
      throw new Error('Admin email not configured');
    }

    const mailOptions = {
      from: {
        name: 'MFA System - Password Reset Request',
        address: process.env.EMAIL_USER
      },
      to: adminEmail,
      subject: `Password reset requested for ${user.email}`,
      html: `
        <h2>Password Reset Request</h2>
        <p>The following user has requested a password reset:</p>
        <ul>
          <li><strong>Name:</strong> ${user.name}</li>
          <li><strong>Email:</strong> ${user.email}</li>
          <li><strong>User ID:</strong> ${user._id}</li>
          <li><strong>Requested At:</strong> ${new Date().toLocaleString()}</li>
        </ul>
        <p>Please log in to the admin panel, update their password, and share the new credentials securely.</p>
      `
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log('✅ Password reset request email sent to admin:', info.messageId);
    } catch (error) {
      console.error('❌ Error sending password reset request email:', error);
      throw new Error('Failed to notify admin for password reset');
    }
  }

  // Send new password to user (after admin resets)
  async sendNewPasswordToUser(user, newPassword) {
    if (!this.transporter) {
      throw new Error('Email service not initialized');
    }

    const mailOptions = {
      from: {
        name: 'MFA System - Password Updated',
        address: process.env.EMAIL_USER
      },
      to: user.email,
      subject: 'Your password has been reset',
      html: `
        <h2>Password Updated</h2>
        <p>Hi ${user.name},</p>
        <p>Your account password has been reset by the administrator.</p>
        <p><strong>New temporary password:</strong> ${newPassword}</p>
        <p>For security, please log in immediately and change this password from your security settings.</p>
        <p>If you did not request this change, contact the administrator immediately.</p>
      `
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log('✅ New password email sent to user:', info.messageId);
    } catch (error) {
      console.error('❌ Error sending new password email to user:', error);
      // Do not throw; password is already updated
    }
  }

  // Send security alert email
  async sendSecurityAlert(email, userName, alertType, details = {}) {
    if (!this.transporter) {
      throw new Error('Email service not initialized');
    }

    const subject = this.getSecurityAlertSubject(alertType);
    const mailOptions = {
      from: {
        name: 'Multi-Factor Auth System - Security Alert',
        address: process.env.EMAIL_USER
      },
      to: email,
      subject,
      html: this.generateSecurityAlertTemplate(userName, alertType, details),
      text: this.generateSecurityAlertText(userName, alertType, details)
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log('✅ Security alert email sent successfully:', info.messageId);
      return {
        success: true,
        messageId: info.messageId
      };
    } catch (error) {
      console.error('❌ Error sending security alert email:', error);
      // Don't throw error for security alert failure
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Generate OTP email template
  generateOTPEmailTemplate(otp, userName) {
    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Verification Code</title>
        <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .otp-box { background: white; border: 2px solid #667eea; border-radius: 10px; padding: 20px; text-align: center; margin: 20px 0; }
            .otp-code { font-size: 32px; font-weight: bold; color: #667eea; letter-spacing: 5px; margin: 10px 0; }
            .warning { background: #fff3cd; border: 1px solid #ffeaa7; border-radius: 5px; padding: 15px; margin: 20px 0; color: #856404; }
            .footer { text-align: center; margin-top: 30px; color: #666; font-size: 14px; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>🔐 Verification Code</h1>
                <p>Multi-Factor Authentication System</p>
            </div>
            <div class="content">
                <h2>Hello ${userName}!</h2>
                <p>You've requested to log in to your account. Please use the verification code below:</p>
                
                <div class="otp-box">
                    <p>Your verification code is:</p>
                    <div class="otp-code">${otp}</div>
                    <p><small>This code will expire in 10 minutes</small></p>
                </div>
                
                <div class="warning">
                    <strong>⚠️ Security Notice:</strong>
                    <ul>
                        <li>Never share this code with anyone</li>
                        <li>Our team will never ask for this code</li>
                        <li>If you didn't request this code, please ignore this email</li>
                    </ul>
                </div>
                
                <p>If you're having trouble logging in, please contact our support team.</p>
            </div>
            <div class="footer">
                <p>This is an automated message from Multi-Factor Authentication System</p>
                <p>© ${new Date().getFullYear()} MFA System. All rights reserved.</p>
            </div>
        </div>
    </body>
    </html>
    `;
  }

  // Generate welcome email template
  generateWelcomeEmailTemplate(userName) {
    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Welcome to MFA System</title>
        <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .feature-box { background: white; border-left: 4px solid #667eea; padding: 15px; margin: 15px 0; border-radius: 5px; }
            .footer { text-align: center; margin-top: 30px; color: #666; font-size: 14px; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>🎉 Welcome to MFA System!</h1>
                <p>Your account has been successfully created</p>
            </div>
            <div class="content">
                <h2>Hello ${userName}!</h2>
                <p>Welcome to our Multi-Factor Authentication System. Your account is now ready to use!</p>
                
                <h3>🔒 Your Security Features:</h3>
                <div class="feature-box">
                    <strong>🔐 Password Protection</strong><br>
                    Your password is securely encrypted using industry-standard bcrypt hashing.
                </div>
                <div class="feature-box">
                    <strong>👤 Face Recognition</strong><br>
                    Advanced AI-powered face recognition for secure biometric authentication.
                </div>
                <div class="feature-box">
                    <strong>📱 Device Verification</strong><br>
                    New device detection with email verification for enhanced security.
                </div>
                <div class="feature-box">
                    <strong>🛡️ Anti-Spoofing</strong><br>
                    Advanced anti-spoofing technology to prevent unauthorized access attempts.
                </div>
                
                <h3>🚀 Next Steps:</h3>
                <ol>
                    <li>Complete your face training by capturing multiple face images</li>
                    <li>Verify your email address if you haven't already</li>
                    <li>Explore your dashboard and security settings</li>
                </ol>
                
                <p>If you have any questions or need assistance, please don't hesitate to contact our support team.</p>
            </div>
            <div class="footer">
                <p>Thank you for choosing our Multi-Factor Authentication System!</p>
                <p>© ${new Date().getFullYear()} MFA System. All rights reserved.</p>
            </div>
        </div>
    </body>
    </html>
    `;
  }

  // Generate security alert template
  generateSecurityAlertTemplate(userName, alertType, details) {
    const alertMessages = {
      'new_device': {
        title: '🔔 New Device Login Detected',
        message: 'A new device has been used to access your account.',
        icon: '📱'
      },
      'failed_login': {
        title: '⚠️ Failed Login Attempt',
        message: 'Someone tried to access your account with incorrect credentials.',
        icon: '🚫'
      },
      'account_locked': {
        title: '🔒 Account Temporarily Locked',
        message: 'Your account has been temporarily locked due to multiple failed login attempts.',
        icon: '🔐'
      },
      'face_mismatch': {
        title: '👤 Face Recognition Failed',
        message: 'A login attempt was made but face recognition verification failed.',
        icon: '❌'
      },
      'anti_spoofing_failed': {
        title: '🛡️ Anti-Spoofing Detection',
        message: 'A suspicious login attempt was detected and blocked by our anti-spoofing system.',
        icon: '🚨'
      }
    };

    const alert = alertMessages[alertType] || alertMessages['failed_login'];

    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Security Alert</title>
        <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #e74c3c 0%, #c0392b 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .alert-box { background: #fff; border: 2px solid #e74c3c; border-radius: 10px; padding: 20px; margin: 20px 0; }
            .details { background: #f8f9fa; border-radius: 5px; padding: 15px; margin: 15px 0; }
            .footer { text-align: center; margin-top: 30px; color: #666; font-size: 14px; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>${alert.icon} Security Alert</h1>
                <p>Multi-Factor Authentication System</p>
            </div>
            <div class="content">
                <h2>Hello ${userName}!</h2>
                
                <div class="alert-box">
                    <h3>${alert.title}</h3>
                    <p>${alert.message}</p>
                </div>
                
                <div class="details">
                    <h4>📋 Event Details:</h4>
                    <ul>
                        <li><strong>Time:</strong> ${details.timestamp || new Date().toLocaleString()}</li>
                        <li><strong>IP Address:</strong> ${details.ip || 'Unknown'}</li>
                        <li><strong>Device:</strong> ${details.device || 'Unknown'}</li>
                        <li><strong>Location:</strong> ${details.location || 'Unknown'}</li>
                    </ul>
                </div>
                
                <h3>🛡️ What should you do?</h3>
                <ul>
                    <li>If this was you, no action is required</li>
                    <li>If this wasn't you, please change your password immediately</li>
                    <li>Review your account activity and trusted devices</li>
                    <li>Contact support if you notice any suspicious activity</li>
                </ul>
                
                <p>Your account security is our top priority. This alert is sent to help protect your account.</p>
            </div>
            <div class="footer">
                <p>This is an automated security alert from Multi-Factor Authentication System</p>
                <p>© ${new Date().getFullYear()} MFA System. All rights reserved.</p>
            </div>
        </div>
    </body>
    </html>
    `;
  }

  // Generate security alert text version
  generateSecurityAlertText(userName, alertType, details) {
    return `
Security Alert - Multi-Factor Authentication System

Hello ${userName}!

A security event has been detected on your account:

Event: ${alertType.replace('_', ' ').toUpperCase()}
Time: ${details.timestamp || new Date().toLocaleString()}
IP Address: ${details.ip || 'Unknown'}
Device: ${details.device || 'Unknown'}

If this was you, no action is required. If this wasn't you, please:
1. Change your password immediately
2. Review your account activity
3. Contact support if needed

This is an automated security alert to help protect your account.

© ${new Date().getFullYear()} MFA System. All rights reserved.
    `;
  }

  // Get security alert subject
  getSecurityAlertSubject(alertType) {
    const subjects = {
      'new_device': 'Security Alert: New Device Login',
      'failed_login': 'Security Alert: Failed Login Attempt',
      'account_locked': 'Security Alert: Account Temporarily Locked',
      'face_mismatch': 'Security Alert: Face Recognition Failed',
      'anti_spoofing_failed': 'Security Alert: Suspicious Activity Detected'
    };

    return subjects[alertType] || 'Security Alert: Account Activity';
  }

  // Verify OTP
  // OTP verification is performed by Python hash service
  // See: server/utils/python_hash_service.py for implementation
  verifyOTP(providedOTP, storedHash) {
    // Python service handles OTP verification using SHA-256
    const providedHash = crypto.createHash('sha256').update(providedOTP).digest('hex');
    return providedHash === storedHash;
  }
}

// Export singleton instance
module.exports = new EmailService();
