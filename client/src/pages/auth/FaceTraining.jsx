import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Camera, Check, ArrowRight, RotateCcw, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import FaceCapture from '../../components/face/FaceCapture';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import toast from 'react-hot-toast';

const FaceTraining = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { trainFace } = useAuth();
  
  const [userId, setUserId] = useState(null);
  const [isNewUser, setIsNewUser] = useState(false);
  const [capturedImages, setCapturedImages] = useState([]);
  const [currentStep, setCurrentStep] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [trainingComplete, setTrainingComplete] = useState(false);
  const [error, setError] = useState(null);

  const REQUIRED_IMAGES = 5;
  const TRAINING_STEPS = [
    { id: 1, title: 'Front View', instruction: 'Look directly at the camera' },
    { id: 2, title: 'Slight Left', instruction: 'Turn your head slightly to the left' },
    { id: 3, title: 'Slight Right', instruction: 'Turn your head slightly to the right' },
    { id: 4, title: 'Slight Up', instruction: 'Tilt your head slightly up' },
    { id: 5, title: 'Natural Pose', instruction: 'Look naturally at the camera' }
  ];

  useEffect(() => {
    // Get userId from location state
    const stateUserId = location.state?.userId;
    const stateIsNewUser = location.state?.isNewUser || false;
    
    if (!stateUserId) {
      toast.error('Invalid session. Please log in again.');
      navigate('/login');
      return;
    }
    
    setUserId(stateUserId);
    setIsNewUser(stateIsNewUser);
  }, [location.state, navigate]);

  const handleCapture = async (captureData) => {
    setIsProcessing(true);
    setError(null);
    
    try {
      const result = await trainFace({
        userId,
        embedding: captureData.embedding,
        confidence: captureData.confidence,
        antiSpoofingScore: captureData.antiSpoofingScore
      });
      
      if (result.success) {
        const newCapturedImages = [...capturedImages, {
          step: currentStep,
          timestamp: new Date()
        }];
        
        setCapturedImages(newCapturedImages);
        
        if (result.data.trainingComplete) {
          setTrainingComplete(true);
          toast.success('Face training completed successfully!');
        } else {
          toast.success(`Step ${currentStep} completed! (${newCapturedImages.length}/${REQUIRED_IMAGES})`);
          
          if (currentStep < REQUIRED_IMAGES) {
            setCurrentStep(currentStep + 1);
          }
        }
      }
    } catch (error) {
      console.error('Face training error:', error);
      setError('Failed to process face image. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleError = (errorMessage) => {
    setError(errorMessage);
    setIsProcessing(false);
  };

  const handleComplete = () => {
    if (isNewUser) {
      toast.success('Registration completed! Please log in to continue.');
      navigate('/login');
    } else {
      navigate('/face-verification', { 
        state: { userId } 
      });
    }
  };

  const handleRetry = () => {
    setError(null);
    setCapturedImages([]);
    setCurrentStep(1);
    setTrainingComplete(false);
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
            <Camera className="h-8 w-8 text-primary-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Face Recognition Training
          </h1>
          <p className="text-gray-600">
            We'll capture multiple photos to create your unique face profile for secure authentication
          </p>
        </div>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">
              Training Progress
            </span>
            <span className="text-sm text-gray-500">
              {capturedImages.length} of {REQUIRED_IMAGES} completed
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-primary-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${(capturedImages.length / REQUIRED_IMAGES) * 100}%` }}
            ></div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Face Capture */}
          <div className="lg:col-span-2">
            {!trainingComplete ? (
              <div>
                {/* Current Step */}
                <div className="mb-6">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-center mb-2">
                      <div className="bg-blue-500 text-white rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold mr-3">
                        {currentStep}
                      </div>
                      <h3 className="text-lg font-semibold text-blue-900">
                        {TRAINING_STEPS[currentStep - 1]?.title}
                      </h3>
                    </div>
                    <p className="text-blue-700 ml-11">
                      {TRAINING_STEPS[currentStep - 1]?.instruction}
                    </p>
                  </div>
                </div>

                {/* Face Capture Component */}
                <FaceCapture
                  onCapture={handleCapture}
                  onError={handleError}
                  isTraining={true}
                  showInstructions={false}
                />

                {isProcessing && (
                  <div className="mt-4 text-center">
                    <LoadingSpinner size="sm" className="mb-2" />
                    <p className="text-sm text-gray-600">Processing face image...</p>
                  </div>
                )}

                {error && (
                  <div className="mt-4 bg-error-50 border border-error-200 rounded-lg p-4">
                    <div className="flex items-center">
                      <AlertTriangle className="h-5 w-5 text-error-500 mr-2" />
                      <p className="text-error-700">{error}</p>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* Training Complete */
              <div className="card text-center">
                <div className="text-success-500 mb-4">
                  <Check size={64} className="mx-auto mb-4" />
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">
                    Training Complete!
                  </h2>
                  <p className="text-gray-600 mb-6">
                    Your face recognition profile has been successfully created. 
                    You can now use face authentication to log in securely.
                  </p>
                </div>

                <div className="flex justify-center space-x-4">
                  <button
                    onClick={handleRetry}
                    className="btn-secondary"
                  >
                    <RotateCcw size={16} className="mr-2" />
                    Retrain
                  </button>
                  <button
                    onClick={handleComplete}
                    className="btn-primary"
                  >
                    Continue
                    <ArrowRight size={16} className="ml-2" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Captured Images */}
            <div className="card">
              <h3 className="text-lg font-semibold mb-4">Captured Images</h3>
              <div className="space-y-3">
                {TRAINING_STEPS.map((step) => {
                  const capturedImage = capturedImages.find(img => img.step === step.id);
                  const isCurrentStep = currentStep === step.id && !trainingComplete;
                  
                  return (
                    <div 
                      key={step.id}
                      className={`flex items-center p-3 rounded-lg border ${
                        capturedImage 
                          ? 'bg-success-50 border-success-200' 
                          : isCurrentStep 
                            ? 'bg-blue-50 border-blue-200' 
                            : 'bg-gray-50 border-gray-200'
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold mr-3 ${
                        capturedImage 
                          ? 'bg-success-500 text-white' 
                          : isCurrentStep 
                            ? 'bg-blue-500 text-white' 
                            : 'bg-gray-300 text-gray-600'
                      }`}>
                        {capturedImage ? <Check size={16} /> : step.id}
                      </div>
                      <div className="flex-1">
                        <p className={`text-sm font-medium ${
                          capturedImage 
                            ? 'text-success-800' 
                            : isCurrentStep 
                              ? 'text-blue-800' 
                              : 'text-gray-600'
                        }`}>
                          {step.title}
                        </p>
                        <p className={`text-xs ${
                          capturedImage 
                            ? 'text-success-600' 
                            : isCurrentStep 
                              ? 'text-blue-600' 
                              : 'text-gray-500'
                        }`}>
                          {capturedImage ? 'Completed' : isCurrentStep ? 'Current' : 'Pending'}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Tips */}
            <div className="card">
              <h3 className="text-lg font-semibold mb-4">Training Tips</h3>
              <ul className="text-sm text-gray-600 space-y-2">
                <li className="flex items-start">
                  <span className="text-primary-500 mr-2">•</span>
                  Ensure good lighting on your face
                </li>
                <li className="flex items-start">
                  <span className="text-primary-500 mr-2">•</span>
                  Remove glasses or hats if possible
                </li>
                <li className="flex items-start">
                  <span className="text-primary-500 mr-2">•</span>
                  Keep your face clearly visible
                </li>
                <li className="flex items-start">
                  <span className="text-primary-500 mr-2">•</span>
                  Follow the pose instructions carefully
                </li>
                <li className="flex items-start">
                  <span className="text-primary-500 mr-2">•</span>
                  Stay still during capture
                </li>
              </ul>
            </div>

            {/* Security Info */}
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <h4 className="text-sm font-medium text-green-800 mb-2">
                🔒 Your Privacy
              </h4>
              <p className="text-xs text-green-700">
                Your face data is encrypted and stored securely. We use advanced 
                algorithms to create a unique mathematical representation that 
                cannot be reverse-engineered.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FaceTraining;
