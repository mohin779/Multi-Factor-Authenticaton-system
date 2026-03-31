import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Shield, 
  User, 
  Activity, 
  Settings, 
  Camera, 
  Smartphone,
  Clock,
  AlertTriangle,
  CheckCircle,
  TrendingUp,
  Eye,
  LogOut
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import axios from 'axios';

const UserDashboard = () => {
  const { user, logout } = useAuth();
  const [securitySummary, setSecuritySummary] = useState(null);
  const [recentActivity, setRecentActivity] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [securityRes, activityRes] = await Promise.all([
        axios.get('/user/security-summary'),
        axios.get('/user/activity?limit=5')
      ]);

      setSecuritySummary(securityRes.data.data);
      setRecentActivity(activityRes.data.data.activities);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getSecurityScoreColor = (score) => {
    if (score >= 80) return 'text-success-600';
    if (score >= 60) return 'text-warning-600';
    return 'text-error-600';
  };

  const getSecurityScoreBg = (score) => {
    if (score >= 80) return 'bg-success-100';
    if (score >= 60) return 'bg-warning-100';
    return 'bg-error-100';
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getActivityIcon = (action) => {
    switch (action) {
      case 'login_success':
        return <CheckCircle size={16} className="text-success-500" />;
      case 'login_failure':
        return <AlertTriangle size={16} className="text-error-500" />;
      case 'face_training':
        return <Camera size={16} className="text-primary-500" />;
      case 'device_added':
        return <Smartphone size={16} className="text-blue-500" />;
      default:
        return <Activity size={16} className="text-gray-500" />;
    }
  };

  const getActivityDescription = (activity) => {
    switch (activity.action) {
      case 'login_success':
        return 'Successful login';
      case 'login_failure':
        return 'Failed login attempt';
      case 'face_training':
        return 'Face training updated';
      case 'device_added':
        return 'New device added';
      case 'profile_updated':
        return 'Profile updated';
      case 'password_changed':
        return 'Password changed';
      default:
        return activity.action.replace('_', ' ');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center">
              <Shield className="h-8 w-8 text-primary-600 mr-3" />
              <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">{user?.name}</p>
                <p className="text-xs text-gray-500">{user?.email}</p>
              </div>
              <button
                onClick={logout}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
                title="Logout"
              >
                <LogOut size={20} />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            Welcome back, {user?.name}! 👋
          </h2>
          <p className="text-gray-600">
            Your account is secured with multi-factor authentication
          </p>
        </div>

        {/* Security Score */}
        {securitySummary && (
          <div className="mb-8">
            <div className="card">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-gray-900">Security Score</h3>
                <div className={`px-3 py-1 rounded-full text-sm font-medium ${getSecurityScoreBg(securitySummary.securityScore)} ${getSecurityScoreColor(securitySummary.securityScore)}`}>
                  {securitySummary.securityLevel.toUpperCase()}
                </div>
              </div>
              
              <div className="flex items-center mb-4">
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-2xl font-bold text-gray-900">
                      {securitySummary.securityScore}/100
                    </span>
                    <TrendingUp className={`h-5 w-5 ${getSecurityScoreColor(securitySummary.securityScore)}`} />
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <div 
                      className={`h-3 rounded-full transition-all duration-300 ${
                        securitySummary.securityScore >= 80 ? 'bg-success-500' :
                        securitySummary.securityScore >= 60 ? 'bg-warning-500' : 'bg-error-500'
                      }`}
                      style={{ width: `${securitySummary.securityScore}%` }}
                    ></div>
                  </div>
                </div>
              </div>

              {securitySummary.recommendations.length > 0 && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h4 className="text-sm font-medium text-blue-800 mb-2">
                    💡 Recommendations
                  </h4>
                  <ul className="text-sm text-blue-700 space-y-1">
                    {securitySummary.recommendations.map((rec, index) => (
                      <li key={index}>• {rec.message}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Quick Actions */}
          <div className="lg:col-span-1">
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
              <div className="space-y-3">
                <Link
                  to="/profile"
                  className="flex items-center p-3 rounded-lg border border-gray-200 hover:border-primary-300 hover:bg-primary-50 transition-colors"
                >
                  <User className="h-5 w-5 text-primary-600 mr-3" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Profile Settings</p>
                    <p className="text-xs text-gray-500">Update your information</p>
                  </div>
                </Link>

                <Link
                  to="/security"
                  className="flex items-center p-3 rounded-lg border border-gray-200 hover:border-primary-300 hover:bg-primary-50 transition-colors"
                >
                  <Shield className="h-5 w-5 text-primary-600 mr-3" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Security Settings</p>
                    <p className="text-xs text-gray-500">Manage face data & devices</p>
                  </div>
                </Link>

                <Link
                  to="/activity"
                  className="flex items-center p-3 rounded-lg border border-gray-200 hover:border-primary-300 hover:bg-primary-50 transition-colors"
                >
                  <Activity className="h-5 w-5 text-primary-600 mr-3" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Activity Log</p>
                    <p className="text-xs text-gray-500">View login history</p>
                  </div>
                </Link>
              </div>
            </div>

            {/* Account Stats */}
            {securitySummary && (
              <div className="card mt-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Account Stats</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <Camera className="h-5 w-5 text-gray-400 mr-2" />
                      <span className="text-sm text-gray-600">Face Training</span>
                    </div>
                    <span className={`text-sm font-medium ${
                      securitySummary.faceTrainingComplete ? 'text-success-600' : 'text-warning-600'
                    }`}>
                      {securitySummary.faceTrainingComplete ? 'Complete' : 'Incomplete'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <Smartphone className="h-5 w-5 text-gray-400 mr-2" />
                      <span className="text-sm text-gray-600">Trusted Devices</span>
                    </div>
                    <span className="text-sm font-medium text-gray-900">
                      {securitySummary.trustedDevicesCount}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <Clock className="h-5 w-5 text-gray-400 mr-2" />
                      <span className="text-sm text-gray-600">Account Age</span>
                    </div>
                    <span className="text-sm font-medium text-gray-900">
                      {securitySummary.accountAge} days
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <Eye className="h-5 w-5 text-gray-400 mr-2" />
                      <span className="text-sm text-gray-600">Last Login</span>
                    </div>
                    <span className="text-sm font-medium text-gray-900">
                      {securitySummary.lastLogin ? formatDate(securitySummary.lastLogin) : 'Never'}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Recent Activity */}
          <div className="lg:col-span-2">
            <div className="card">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-900">Recent Activity</h3>
                <Link
                  to="/activity"
                  className="text-sm text-primary-600 hover:text-primary-500 font-medium"
                >
                  View All
                </Link>
              </div>

              {recentActivity.length > 0 ? (
                <div className="space-y-4">
                  {recentActivity.map((activity, index) => (
                    <div key={index} className="flex items-center p-4 bg-gray-50 rounded-lg">
                      <div className="mr-3">
                        {getActivityIcon(activity.action)}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-900">
                          {getActivityDescription(activity)}
                        </p>
                        <p className="text-xs text-gray-500">
                          {formatDate(activity.timestamp)}
                        </p>
                      </div>
                      {activity.severity === 'warning' && (
                        <AlertTriangle size={16} className="text-warning-500" />
                      )}
                      {activity.severity === 'error' && (
                        <AlertTriangle size={16} className="text-error-500" />
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Activity className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">No recent activity</p>
                </div>
              )}
            </div>

            {/* Security Features */}
            <div className="card mt-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Security Features</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center p-3 bg-success-50 rounded-lg">
                  <CheckCircle className="h-5 w-5 text-success-500 mr-3" />
                  <div>
                    <p className="text-sm font-medium text-success-800">Face Recognition</p>
                    <p className="text-xs text-success-600">Active</p>
                  </div>
                </div>

                <div className="flex items-center p-3 bg-success-50 rounded-lg">
                  <CheckCircle className="h-5 w-5 text-success-500 mr-3" />
                  <div>
                    <p className="text-sm font-medium text-success-800">Anti-Spoofing</p>
                    <p className="text-xs text-success-600">Enabled</p>
                  </div>
                </div>

                <div className="flex items-center p-3 bg-success-50 rounded-lg">
                  <CheckCircle className="h-5 w-5 text-success-500 mr-3" />
                  <div>
                    <p className="text-sm font-medium text-success-800">Device Verification</p>
                    <p className="text-xs text-success-600">Active</p>
                  </div>
                </div>

                <div className="flex items-center p-3 bg-success-50 rounded-lg">
                  <CheckCircle className="h-5 w-5 text-success-500 mr-3" />
                  <div>
                    <p className="text-sm font-medium text-success-800">Email OTP</p>
                    <p className="text-xs text-success-600">Configured</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserDashboard;
