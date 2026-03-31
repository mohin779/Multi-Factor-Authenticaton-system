import React, { createContext, useContext, useReducer, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';

// Create context
const AuthContext = createContext();

// Action types
const AUTH_ACTIONS = {
  LOGIN_START: 'LOGIN_START',
  LOGIN_SUCCESS: 'LOGIN_SUCCESS',
  LOGIN_FAILURE: 'LOGIN_FAILURE',
  LOGOUT: 'LOGOUT',
  SET_USER: 'SET_USER',
  SET_LOADING: 'SET_LOADING',
  CLEAR_ERROR: 'CLEAR_ERROR',
  UPDATE_USER: 'UPDATE_USER'
};

// Initial state
const initialState = {
  user: null,
  token: localStorage.getItem('token'),
  isAuthenticated: false,
  isLoading: true,
  error: null
};

// Reducer
const authReducer = (state, action) => {
  switch (action.type) {
    case AUTH_ACTIONS.LOGIN_START:
      return {
        ...state,
        isLoading: true,
        error: null
      };
    
    case AUTH_ACTIONS.LOGIN_SUCCESS:
      return {
        ...state,
        user: action.payload.user,
        token: action.payload.token,
        isAuthenticated: true,
        isLoading: false,
        error: null
      };
    
    case AUTH_ACTIONS.LOGIN_FAILURE:
      return {
        ...state,
        user: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
        error: action.payload
      };
    
    case AUTH_ACTIONS.LOGOUT:
      return {
        ...state,
        user: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
        error: null
      };
    
    case AUTH_ACTIONS.SET_USER:
      return {
        ...state,
        user: action.payload,
        isAuthenticated: true,
        isLoading: false
      };
    
    case AUTH_ACTIONS.SET_LOADING:
      return {
        ...state,
        isLoading: action.payload
      };
    
    case AUTH_ACTIONS.CLEAR_ERROR:
      return {
        ...state,
        error: null
      };
    
    case AUTH_ACTIONS.UPDATE_USER:
      return {
        ...state,
        user: { ...state.user, ...action.payload }
      };
    
    default:
      return state;
  }
};

// Configure axios defaults
axios.defaults.baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Auth Provider Component
export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);
  
  // Track if initial auth check is complete to avoid showing "session expired" on page load
  const isInitialAuthCheckRef = React.useRef(true);

  // Set up axios interceptors
  useEffect(() => {
    // Request interceptor to add token
    const requestInterceptor = axios.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor to handle token expiration
    const responseInterceptor = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          // Only show session expired message if not during initial auth check
          // and if user was previously authenticated
          const wasAuthenticated = localStorage.getItem('token') && !isInitialAuthCheckRef.current;
          
          // Clear token and dispatch logout
          localStorage.removeItem('token');
          dispatch({ type: AUTH_ACTIONS.LOGOUT });
          
          // Only show toast if user was actually logged in (not during initial check)
          if (wasAuthenticated && !error.config?.url?.includes('/auth/me')) {
            toast.error('Session expired. Please log in again.');
          }
        }
        return Promise.reject(error);
      }
    );

    // Cleanup interceptors
    return () => {
      axios.interceptors.request.eject(requestInterceptor);
      axios.interceptors.response.eject(responseInterceptor);
    };
  }, []);

  // Load user on app start
  useEffect(() => {
    const loadUser = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const response = await axios.get('/auth/me');
          dispatch({
            type: AUTH_ACTIONS.SET_USER,
            payload: response.data.user
          });
        } catch (error) {
          console.error('Error loading user:', error);
          localStorage.removeItem('token');
          dispatch({ type: AUTH_ACTIONS.LOGOUT });
        }
      } else {
        dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: false });
      }
      // Mark initial auth check as complete
      isInitialAuthCheckRef.current = false;
    };

    loadUser();
  }, []);

  // Auth functions
  const register = async (userData) => {
    try {
      dispatch({ type: AUTH_ACTIONS.LOGIN_START });
      
      const response = await axios.post('/auth/register', userData);
      
      if (response.data.step === 'otp_verification') {
        dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: false });
        toast.success('Registration successful! OTP sent to your email.');
        return {
          success: true,
          step: 'otp_verification',
          userId: response.data.userId
        };
      }
      
      // Fallback (should not happen with new flow)
      const { token, user } = response.data;
      localStorage.setItem('token', token);
      
      dispatch({
        type: AUTH_ACTIONS.LOGIN_SUCCESS,
        payload: { user, token }
      });
      
      toast.success('Registration successful!');
      return { success: true, user };
      
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Registration failed';
      
      dispatch({
        type: AUTH_ACTIONS.LOGIN_FAILURE,
        payload: errorMessage
      });
      
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    }
  };

  const login = async (credentials) => {
    try {
      dispatch({ type: AUTH_ACTIONS.LOGIN_START });
      
      const response = await axios.post('/auth/login', credentials);
      
      if (response.data.step === 'otp_verification') {
        dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: false });
        toast.success('Password verified! OTP sent to your email.');
        return {
          success: true,
          step: 'otp_verification',
          userId: response.data.userId
        };
      }
      
      if (response.data.step === 'face_training_required') {
        dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: false });
        return {
          success: true,
          step: 'face_training_required',
          userId: response.data.userId
        };
      }
      
      if (response.data.step === 'face_verification') {
        dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: false });
        return {
          success: true,
          step: 'face_verification',
          userId: response.data.userId
        };
      }
      
      // Complete login (should not happen with new flow)
      const { token, user } = response.data;
      localStorage.setItem('token', token);
      
      dispatch({
        type: AUTH_ACTIONS.LOGIN_SUCCESS,
        payload: { user, token }
      });
      
      toast.success('Login successful!');
      return { success: true, user };
      
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Login failed';
      
      dispatch({
        type: AUTH_ACTIONS.LOGIN_FAILURE,
        payload: errorMessage
      });
      
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    }
  };

  const trainFace = async (payload) => {
    try {
      const response = await axios.post('/auth/train-face', payload);
      
      return {
        success: true,
        data: response.data
      };
      
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Face training failed';
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    }
  };

  const verifyFace = async (payload) => {
    try {
      const response = await axios.post('/auth/verify-face', payload);
      
      if (response.data.step === 'otp_verification') {
        return {
          success: true,
          step: 'otp_verification',
          userId: response.data.userId
        };
      }
      
      // Complete login
      const { token, user } = response.data;
      localStorage.setItem('token', token);
      
      dispatch({
        type: AUTH_ACTIONS.LOGIN_SUCCESS,
        payload: { user, token }
      });
      
      toast.success('Face verification successful!');
      return { success: true, user };
      
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Face verification failed';
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    }
  };

  const verifyOTP = async (userId, otp) => {
    try {
      const response = await axios.post('/auth/verify-otp', { userId, otp });
      
      if (response.data.step === 'face_training_required') {
        toast.success('OTP verified! Please complete face training.');
        return {
          success: true,
          step: 'face_training_required',
          userId: response.data.userId
        };
      }
      
      if (response.data.step === 'face_verification') {
        toast.success('OTP verified! Please verify your face.');
        return {
          success: true,
          step: 'face_verification',
          userId: response.data.userId
        };
      }
      
      // Complete login (should not happen with new flow)
      const { token, user } = response.data;
      localStorage.setItem('token', token);
      
      dispatch({
        type: AUTH_ACTIONS.LOGIN_SUCCESS,
        payload: { user, token }
      });
      
      toast.success('OTP verification successful!');
      return { success: true, user };
      
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'OTP verification failed';
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    }
  };

  const resendOTP = async (userId) => {
    try {
      await axios.post('/auth/resend-otp', { userId });
      toast.success('OTP sent successfully!');
      return { success: true };
      
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Failed to send OTP';
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    }
  };

  const logout = async () => {
    try {
      await axios.post('/auth/logout');
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      localStorage.removeItem('token');
      dispatch({ type: AUTH_ACTIONS.LOGOUT });
      toast.success('Logged out successfully');
    }
  };

  const updateProfile = async (profileData) => {
    try {
      const response = await axios.put('/user/profile', profileData);
      
      dispatch({
        type: AUTH_ACTIONS.UPDATE_USER,
        payload: response.data.user
      });
      
      toast.success('Profile updated successfully!');
      return { success: true, user: response.data.user };
      
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Profile update failed';
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    }
  };

  const changePassword = async (passwordData) => {
    try {
      await axios.put('/user/password', passwordData);
      toast.success('Password changed successfully!');
      return { success: true };
      
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Password change failed';
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    }
  };

  const clearError = () => {
    dispatch({ type: AUTH_ACTIONS.CLEAR_ERROR });
  };

  // Context value
  const value = {
    // State
    user: state.user,
    token: state.token,
    isAuthenticated: state.isAuthenticated,
    isLoading: state.isLoading,
    error: state.error,
    
    // Actions
    register,
    login,
    trainFace,
    verifyFace,
    verifyOTP,
    resendOTP,
    logout,
    updateProfile,
    changePassword,
    clearError
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to use auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
