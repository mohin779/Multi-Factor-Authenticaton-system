import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Shield, ArrowRight, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import FaceCapture from '../../components/face/FaceCapture';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import toast from 'react-hot-toast';

const FaceVerification = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { verifyFace } = useAuth();
  
  const [userId, setUserId] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [verificationAttempts, setVerificationAttempts] = useState(0);

  const MAX_ATTEMPTS = 3;

  useEffect(() => {
    // Get data from location state
    const stateUserId = location.state?.userId;
    
    if (!stateUserId) {
      toast.error('Invalid session. Please log in again.');
      navigate('/login');
      return;
    }
    
    setUserId(stateUserId);
  }, [location.state, navigate]);

  const handleCapture = async (captureData) => {
    setIsProcessing(true);
    setError(null);
    
    try {
      const result = await verifyFace({
        userId,
        embedding: captureData.embedding,
        antiSpoofingScore: captureData.antiSpoofingScore,
        deviceInfo: {
          browser: navigator.userAgent,
          os: navigator.platform
        }
      });
      
      if (result.success) {
        if (result.step === 'otp_verification') {
          navigate('/otp-verification', { 
            state: { userId: result.userId } 
          });
        } else {
          // Complete login - redirect based on user role
          const redirectPath = result.user?.role === 'admin' ? '/admin' : '/dashboard';
          navigate(redirectPath, { replace: true });
        }
      }
    } catch (error) {
      console.error('Face verification error:', error);
      setVerificationAttempts(prev => prev + 1);
      
      // Get error message from response
      const errorMessage = error.response?.data?.message || error.message || 'Face verification failed';
      
      // Improve error message for face mismatch
      let displayError = errorMessage;
      if (errorMessage.toLowerCase().includes('face') && errorMessage.toLowerCase().includes('match')) {
        displayError = 'Face not matched. Please try again.';
      } else if (errorMessage.toLowerCase().includes('threshold') || errorMessage.toLowerCase().includes('similarity')) {
        displayError = 'Face not matched. Please try again.';
      }
      
      if (verificationAttempts + 1 >= MAX_ATTEMPTS) {
        setError('Too many failed attempts. Please try logging in again.');
        setTimeout(() => {
          navigate('/login');
        }, 3000);
      } else {
        setError(`${displayError} ${MAX_ATTEMPTS - verificationAttempts - 1} attempts remaining.`);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleError = (errorMessage) => {
    setError(errorMessage);
    setIsProcessing(false);
  };

  const handleBackToLogin = () => {
    navigate('/login');
  };

  if (!userId) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="mx-auto h-16 w-16 bg-primary-100 rounded-full flex items-center justify-center mb-4">
            <Shield className="h-8 w-8 text-primary-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Face Verification
          </h1>
          <p className="text-gray-600">
            Please look at the camera for face recognition verification
          </p>
        </div>

        {/* Verification Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-center space-x-4">
            <div className="flex items-center">
              <div className="bg-success-500 text-white rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold">
                ✓
              </div>
              <span className="ml-2 text-sm text-success-600 font-medium">Password</span>
            </div>
            <div className="w-8 h-px bg-gray-300"></div>
            <div className="flex items-center">
              <div className="bg-success-500 text-white rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold">
                ✓
              </div>
              <span className="ml-2 text-sm text-success-600 font-medium">Email OTP</span>
            </div>
            <div className="w-8 h-px bg-gray-300"></div>
            <div className="flex items-center">
              <div className="bg-primary-500 text-white rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold">
                3
              </div>
              <span className="ml-2 text-sm text-primary-600 font-medium">Face Recognition</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Face Verification */}
          <div className="lg:col-span-2">
            <FaceCapture
              onCapture={handleCapture}
              onError={handleError}
              isTraining={false}
              showInstructions={true}
            />

            {isProcessing && (
              <div className="mt-4 text-center">
                <LoadingSpinner size="sm" className="mb-2" />
                <p className="text-sm text-gray-600">Verifying your identity...</p>
              </div>
            )}

            {error && (
              <div className="mt-4 bg-error-50 border border-error-200 rounded-lg p-4">
                <div className="flex items-center">
                  <AlertTriangle className="h-5 w-5 text-error-500 mr-2" />
                  <p className="text-error-700">{error}</p>
                </div>
                {verificationAttempts >= MAX_ATTEMPTS && (
                  <div className="mt-3">
                    <button
                      onClick={handleBackToLogin}
                      className="btn-primary"
                    >
                      Back to Login
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Verification Status */}
            <div className="card">
              <h3 className="text-lg font-semibold mb-4">Verification Status</h3>
              <div className="space-y-3">
                <div className="flex items-center p-3 rounded-lg bg-success-50 border border-success-200">
                  <div className="w-8 h-8 rounded-full bg-success-500 text-white flex items-center justify-center text-sm font-bold mr-3">
                    ✓
                  </div>
                  <div>
                    <p className="text-sm font-medium text-success-800">Password Verified</p>
                    <p className="text-xs text-success-600">Credentials confirmed</p>
                  </div>
                </div>
                
                <div className="flex items-center p-3 rounded-lg bg-success-50 border border-success-200">
                  <div className="w-8 h-8 rounded-full bg-success-500 text-white flex items-center justify-center text-sm font-bold mr-3">
                    ✓
                  </div>
                  <div>
                    <p className="text-sm font-medium text-success-800">Email OTP Verified</p>
                    <p className="text-xs text-success-600">OTP confirmed</p>
                  </div>
                </div>
                
                <div className="flex items-center p-3 rounded-lg bg-blue-50 border border-blue-200">
                  <div className="w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center text-sm font-bold mr-3">
                    3
                  </div>
                  <div>
                    <p className="text-sm font-medium text-blue-800">Face Recognition</p>
                    <p className="text-xs text-blue-600">In progress...</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Security Features */}
            <div className="card">
              <h3 className="text-lg font-semibold mb-4">Security Features</h3>
              <ul className="text-sm text-gray-600 space-y-2">
                <li className="flex items-start">
                  <span className="text-success-500 mr-2">✓</span>
                  Anti-spoofing detection
                </li>
                <li className="flex items-start">
                  <span className="text-success-500 mr-2">✓</span>
                  Live face verification
                </li>
                <li className="flex items-start">
                  <span className="text-success-500 mr-2">✓</span>
                  Encrypted face data
                </li>
                <li className="flex items-start">
                  <span className="text-success-500 mr-2">✓</span>
                  Device fingerprinting
                </li>
                <li className="flex items-start">
                  <span className="text-success-500 mr-2">✓</span>
                  Real-time monitoring
                </li>
              </ul>
            </div>

            {/* Attempts Counter */}
            {verificationAttempts > 0 && (
              <div className="bg-warning-50 border border-warning-200 rounded-lg p-4">
                <h4 className="text-sm font-medium text-warning-800 mb-2">
                  ⚠️ Verification Attempts
                </h4>
                <p className="text-xs text-warning-700">
                  Failed attempts: {verificationAttempts} of {MAX_ATTEMPTS}
                </p>
                <div className="w-full bg-warning-200 rounded-full h-2 mt-2">
                  <div 
                    className="bg-warning-500 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${(verificationAttempts / MAX_ATTEMPTS) * 100}%` }}
                  ></div>
                </div>
              </div>
            )}

            {/* Help */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="text-sm font-medium text-blue-800 mb-2">
                💡 Having trouble?
              </h4>
              <ul className="text-xs text-blue-700 space-y-1">
                <li>• Ensure your face is well-lit</li>
                <li>• Look directly at the camera</li>
                <li>• Remove glasses if needed</li>
                <li>• Stay still during verification</li>
              </ul>
              <button
                onClick={handleBackToLogin}
                className="mt-3 text-xs text-blue-600 hover:text-blue-800 underline"
              >
                Back to login
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FaceVerification;
