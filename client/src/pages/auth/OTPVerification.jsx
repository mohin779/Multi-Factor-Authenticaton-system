import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Shield, Mail, RotateCcw, ArrowRight } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import toast from 'react-hot-toast';

const OTPVerification = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { verifyOTP, resendOTP } = useAuth();
  
  const [userId, setUserId] = useState(null);
  const [isRegistration, setIsRegistration] = useState(false);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [timeLeft, setTimeLeft] = useState(300); // 5 minutes
  const [canResend, setCanResend] = useState(false);
  
  const inputRefs = useRef([]);

  useEffect(() => {
    const stateUserId = location.state?.userId;
    const stateIsRegistration = location.state?.isRegistration || false;
    
    if (!stateUserId) {
      toast.error('Invalid session. Please log in again.');
      navigate('/login');
      return;
    }
    
    setUserId(stateUserId);
    setIsRegistration(stateIsRegistration);
  }, [location.state, navigate]);

  // Countdown timer
  useEffect(() => {
    if (timeLeft > 0) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      setCanResend(true);
    }
  }, [timeLeft]);

  const handleOtpChange = (index, value) => {
    if (value.length > 1) return; // Only allow single digit
    
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when all fields are filled
    if (newOtp.every(digit => digit !== '') && newOtp.join('').length === 6) {
      handleVerify(newOtp.join(''));
    }
  };

  const handleKeyDown = (index, e) => {
    // Handle backspace
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').slice(0, 6);
    
    if (/^\d{6}$/.test(pastedData)) {
      const newOtp = pastedData.split('');
      setOtp(newOtp);
      handleVerify(pastedData);
    }
  };

  const handleVerify = async (otpValue = otp.join('')) => {
    if (otpValue.length !== 6) {
      toast.error('Please enter all 6 digits');
      return;
    }

    setIsVerifying(true);
    
    try {
      const result = await verifyOTP(userId, otpValue);
      
      if (result.success) {
        // Check if face training is required (for new registrations)
        if (result.step === 'face_training_required') {
          navigate('/face-training', { 
            state: { userId: result.userId, isNewUser: isRegistration } 
          });
        } else if (result.step === 'face_verification') {
          navigate('/face-verification', { 
            state: { userId: result.userId } 
          });
        } else {
          // Complete login - redirect based on user role
          const redirectPath = result.user?.role === 'admin' ? '/admin' : '/dashboard';
          navigate(redirectPath, { replace: true });
        }
      }
    } catch (error) {
      console.error('OTP verification error:', error);
      // Clear OTP on error
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    setIsResending(true);
    
    try {
      const result = await resendOTP(userId);
      
      if (result.success) {
        setTimeLeft(300); // Reset timer
        setCanResend(false);
        setOtp(['', '', '', '', '', '']);
        inputRefs.current[0]?.focus();
      }
    } catch (error) {
      console.error('Resend OTP error:', error);
    } finally {
      setIsResending(false);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (!userId) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="mx-auto h-16 w-16 bg-primary-100 rounded-full flex items-center justify-center mb-4">
            <Mail className="h-8 w-8 text-primary-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Email Verification
          </h1>
          <p className="text-gray-600">
            We've sent a 6-digit code to your email address
          </p>
        </div>

        {/* Verification Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-center space-x-4">
            <div className="flex items-center">
              <div className="bg-success-500 text-white rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold">
                ✓
              </div>
              <span className="ml-2 text-sm text-success-600 font-medium">
                {isRegistration ? 'Registration' : 'Password'}
              </span>
            </div>
            <div className="w-8 h-px bg-gray-300"></div>
            <div className="flex items-center">
              <div className="bg-primary-500 text-white rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold">
                2
              </div>
              <span className="ml-2 text-sm text-primary-600 font-medium">Email OTP</span>
            </div>
            <div className="w-8 h-px bg-gray-300"></div>
            <div className="flex items-center">
              <div className="bg-gray-300 text-gray-600 rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold">
                3
              </div>
              <span className="ml-2 text-sm text-gray-600 font-medium">
                {isRegistration ? 'Face Training' : 'Face Recognition'}
              </span>
            </div>
          </div>
        </div>

        {/* OTP Input */}
        <div className="card">
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-4 text-center">
              Enter the 6-digit code
            </label>
            <div className="flex justify-center space-x-3">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  ref={el => inputRefs.current[index] = el}
                  type="text"
                  inputMode="numeric"
                  maxLength="1"
                  value={digit}
                  onChange={(e) => handleOtpChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  onPaste={handlePaste}
                  className="w-12 h-12 text-center text-xl font-bold border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  disabled={isVerifying}
                />
              ))}
            </div>
          </div>

          {/* Timer */}
          <div className="text-center mb-6">
            {timeLeft > 0 ? (
              <p className="text-sm text-gray-600">
                Code expires in <span className="font-medium text-primary-600">{formatTime(timeLeft)}</span>
              </p>
            ) : (
              <p className="text-sm text-error-600">
                Code has expired. Please request a new one.
              </p>
            )}
          </div>

          {/* Verify Button */}
          <button
            onClick={() => handleVerify()}
            disabled={isVerifying || otp.some(digit => !digit)}
            className="w-full btn-primary py-3 text-lg mb-4"
          >
            {isVerifying ? (
              <>
                <LoadingSpinner size="sm" className="mr-2" />
                Verifying...
              </>
            ) : (
              <>
                Verify Code
                <ArrowRight size={16} className="ml-2" />
              </>
            )}
          </button>

          {/* Resend Button */}
          <div className="text-center">
            <button
              onClick={handleResend}
              disabled={!canResend || isResending}
              className={`text-sm font-medium ${
                canResend 
                  ? 'text-primary-600 hover:text-primary-500' 
                  : 'text-gray-400 cursor-not-allowed'
              }`}
            >
              {isResending ? (
                <>
                  <LoadingSpinner size="sm" className="mr-1" />
                  Sending...
                </>
              ) : (
                <>
                  <RotateCcw size={14} className="mr-1 inline" />
                  Resend Code
                </>
              )}
            </button>
          </div>
        </div>

        {/* Help */}
        <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="text-sm font-medium text-blue-800 mb-2">
            📧 Didn't receive the code?
          </h3>
          <ul className="text-xs text-blue-700 space-y-1">
            <li>• Check your spam/junk folder</li>
            <li>• Ensure your email address is correct</li>
            <li>• Wait a few minutes for delivery</li>
            <li>• Click "Resend Code" if timer expires</li>
          </ul>
        </div>

        {/* Back to Login */}
        <div className="mt-4 text-center">
          <button
            onClick={() => navigate('/login')}
            className="text-sm text-gray-600 hover:text-gray-800"
          >
            Back to Login
          </button>
        </div>
      </div>
    </div>
  );
};

export default OTPVerification;
