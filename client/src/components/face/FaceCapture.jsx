import React, { useRef, useEffect, useState, useCallback } from 'react';
import Webcam from 'react-webcam';
import * as faceapi from 'face-api.js';
import { Camera, CameraOff, RotateCcw, Check, AlertTriangle } from 'lucide-react';
import LoadingSpinner from '../common/LoadingSpinner';

const FaceCapture = ({ 
  onCapture, 
  onError, 
  isTraining = false, 
  showInstructions = true,
  className = '' 
}) => {
  const webcamRef = useRef(null);
  const canvasRef = useRef(null);
  const [isWebcamReady, setIsWebcamReady] = useState(false);
  const [isModelLoaded, setIsModelLoaded] = useState(false);
  const [faceDetected, setFaceDetected] = useState(false);
  const [faceQuality, setFaceQuality] = useState(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [error, setError] = useState(null);
  const [detectionInterval, setDetectionInterval] = useState(null);
  const [lastDetection, setLastDetection] = useState(null);

  // Load face-api.js models
  useEffect(() => {
    const loadModels = async () => {
      try {
        const MODEL_URL = '/models'; // Models should be in public/models folder
        
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
          faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
          faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
          faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL)
        ]);
        
        setIsModelLoaded(true);
      } catch (error) {
        console.error('Error loading face detection models:', error);
        setError('Failed to load face detection models');
        onError?.('Failed to load face detection models');
      }
    };

    loadModels();
  }, [onError]);

  // Start face detection when webcam and models are ready
  useEffect(() => {
    if (isWebcamReady && isModelLoaded && !detectionInterval) {
      startFaceDetection();
    }

    return () => {
      if (detectionInterval) {
        clearInterval(detectionInterval);
      }
    };
  }, [isWebcamReady, isModelLoaded]);

  const startFaceDetection = useCallback(() => {
    const interval = setInterval(async () => {
      if (webcamRef.current && canvasRef.current) {
        await detectFace();
      }
    }, 100); // Check every 100ms

    setDetectionInterval(interval);
  }, []);

  const detectFace = async () => {
    try {
      const video = webcamRef.current?.video;
      const canvas = canvasRef.current;
      
      if (!video || !canvas) return;

      const displaySize = { width: video.videoWidth, height: video.videoHeight };
      faceapi.matchDimensions(canvas, displaySize);

      // First detect faces with landmarks and expressions
      let detections = await faceapi
        .detectAllFaces(video, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks()
        .withFaceExpressions();

      // Clear previous drawings
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (detections.length > 0) {
        const detection = detections[0]; // Use first detected face
        
        const resizedDetections = faceapi.resizeResults(detections, displaySize);
        faceapi.draw.drawDetections(canvas, resizedDetections);
        faceapi.draw.drawFaceLandmarks(canvas, resizedDetections);

        const quality = analyzeFaceQuality(detection, displaySize);
        setFaceQuality(quality);
        setFaceDetected(true);
        setLastDetection(detection);
      } else {
        setFaceDetected(false);
        setFaceQuality(null);
        setLastDetection(null);
      }
    } catch (error) {
      console.error('Face detection error:', error);
    }
  };

  const analyzeFaceQuality = (detection, displaySize) => {
    const { box } = detection.detection;
    const { width, height } = displaySize;
    
    const issues = [];
    let score = 100;

    // Check face size
    const faceArea = box.width * box.height;
    const imageArea = width * height;
    const faceRatio = faceArea / imageArea;

    if (faceRatio < 0.05) {
      issues.push('Face too small - move closer');
      score -= 30;
    } else if (faceRatio > 0.4) {
      issues.push('Face too large - move back');
      score -= 20;
    }

    // Check face position
    const centerX = box.x + box.width / 2;
    const centerY = box.y + box.height / 2;
    const imageCenterX = width / 2;
    const imageCenterY = height / 2;

    const offsetX = Math.abs(centerX - imageCenterX) / width;
    const offsetY = Math.abs(centerY - imageCenterY) / height;

    if (offsetX > 0.2) {
      issues.push('Center your face horizontally');
      score -= 15;
    }

    if (offsetY > 0.2) {
      issues.push('Center your face vertically');
      score -= 15;
    }

    // Check confidence
    if (detection.detection.score < 0.8) {
      issues.push('Face detection confidence low');
      score -= 20;
    }

    return {
      score: Math.max(0, score),
      issues,
      isGood: score >= 80 && issues.length === 0
    };
  };

  const capturePhoto = useCallback(async () => {
    if (!faceDetected || !faceQuality?.isGood || isCapturing) {
      return;
    }

    setIsCapturing(true);
    
    try {
      const video = webcamRef.current.video;
      
      // Get face descriptor at capture time
      const fullDetection = await faceapi
        .detectSingleFace(video, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks()
        .withFaceDescriptor();
      
      if (!fullDetection) {
        throw new Error('No face detected during capture');
      }

      const descriptor = Array.from(fullDetection.descriptor);

      onCapture({
        embedding: descriptor,
        confidence: fullDetection.detection.score,
        antiSpoofingScore: faceQuality.score / 100,
        box: fullDetection.detection.box
      });
    } catch (error) {
      console.error('Capture error:', error);
      setError('Failed to capture - please try again');
      onError?.('Failed to capture image');
    } finally {
      setIsCapturing(false);
    }
  }, [faceDetected, faceQuality, isCapturing, onCapture, onError]);

  const resetCapture = () => {
    setError(null);
    setFaceDetected(false);
    setFaceQuality(null);
    setLastDetection(null);
  };

  if (error) {
    return (
      <div className={`card text-center ${className}`}>
        <div className="text-error-500 mb-4">
          <AlertTriangle size={48} className="mx-auto mb-2" />
          <p className="text-lg font-medium">Camera Error</p>
          <p className="text-sm text-gray-600 mt-1">{error}</p>
        </div>
        <button 
          onClick={resetCapture}
          className="btn-primary"
        >
          <RotateCcw size={16} className="mr-2" />
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className={`card ${className}`}>
      {showInstructions && (
        <div className="mb-6">
          <h3 className="text-lg font-semibold mb-2">
            {isTraining ? 'Face Training' : 'Face Verification'}
          </h3>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• Position your face in the center of the camera</li>
              <li>• Ensure good lighting on your face</li>
              <li>• Look directly at the camera</li>
              <li>• Keep your face steady and visible</li>
              {isTraining && <li>• Multiple photos will be taken for better accuracy</li>}
            </ul>
          </div>
        </div>
      )}

      <div className="relative">
        {/* Webcam */}
        <div className="relative rounded-lg overflow-hidden bg-gray-900">
          <Webcam
            ref={webcamRef}
            audio={false}
            screenshotFormat="image/jpeg"
            videoConstraints={{
              width: 640,
              height: 480,
              facingMode: "user"
            }}
            onUserMedia={() => setIsWebcamReady(true)}
            onUserMediaError={(error) => {
              console.error('Webcam error:', error);
              setError('Camera access denied or not available');
              onError?.('Camera access denied or not available');
            }}
            className="w-full h-auto"
          />
          
          {/* Face detection overlay */}
          <canvas
            ref={canvasRef}
            className="absolute top-0 left-0 w-full h-full pointer-events-none"
          />

          {/* Loading overlay */}
          {(!isWebcamReady || !isModelLoaded) && (
            <div className="absolute inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center">
              <div className="text-center text-white">
                <LoadingSpinner size="lg" className="mb-4" />
                <p className="text-sm">
                  {!isWebcamReady ? 'Starting camera...' : 'Loading face detection...'}
                </p>
              </div>
            </div>
          )}

          {/* Face detection status */}
          {isWebcamReady && isModelLoaded && (
            <div className="absolute top-4 left-4 right-4">
              <div className={`p-3 rounded-lg ${
                faceDetected 
                  ? (faceQuality?.isGood ? 'bg-success-100 border border-success-300' : 'bg-warning-100 border border-warning-300')
                  : 'bg-error-100 border border-error-300'
              }`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    {faceDetected ? (
                      faceQuality?.isGood ? (
                        <Check size={20} className="text-success-600 mr-2" />
                      ) : (
                        <AlertTriangle size={20} className="text-warning-600 mr-2" />
                      )
                    ) : (
                      <CameraOff size={20} className="text-error-600 mr-2" />
                    )}
                    <span className={`text-sm font-medium ${
                      faceDetected 
                        ? (faceQuality?.isGood ? 'text-success-800' : 'text-warning-800')
                        : 'text-error-800'
                    }`}>
                      {faceDetected 
                        ? (faceQuality?.isGood ? 'Face detected - Ready!' : 'Face detected - Adjust position')
                        : 'No face detected'
                      }
                    </span>
                  </div>
                  {faceQuality && (
                    <span className={`text-xs px-2 py-1 rounded ${
                      faceQuality.isGood ? 'bg-success-200 text-success-800' : 'bg-warning-200 text-warning-800'
                    }`}>
                      {faceQuality.score}%
                    </span>
                  )}
                </div>
                
                {faceQuality?.issues && faceQuality.issues.length > 0 && (
                  <div className="mt-2">
                    {faceQuality.issues.map((issue, index) => (
                      <p key={index} className="text-xs text-warning-700">
                        • {issue}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Capture button */}
        <div className="mt-6 text-center">
          <button
            onClick={capturePhoto}
            disabled={!faceDetected || !faceQuality?.isGood || isCapturing}
            className={`btn-primary px-8 py-3 text-lg ${
              (!faceDetected || !faceQuality?.isGood) ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            {isCapturing ? (
              <>
                <LoadingSpinner size="sm" className="mr-2" />
                Capturing...
              </>
            ) : (
              <>
                <Camera size={20} className="mr-2" />
                Capture Photo
              </>
            )}
          </button>
          
          {faceDetected && !faceQuality?.isGood && (
            <p className="text-sm text-warning-600 mt-2">
              Adjust your position for better quality
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default FaceCapture;
