import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  Activity as ActivityIcon, 
  Filter,
  Calendar,
  MapPin,
  Smartphone,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Camera,
  Shield,
  User,
  Key
} from 'lucide-react';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import axios from 'axios';

const Activity = () => {
  const [activities, setActivities] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  const ITEMS_PER_PAGE = 20;

  const filterOptions = [
    { value: 'all', label: 'All Activity' },
    { value: 'login_success', label: 'Successful Logins' },
    { value: 'login_failure', label: 'Failed Logins' },
    { value: 'face_training', label: 'Face Training' },
    { value: 'profile_updated', label: 'Profile Updates' },
    { value: 'password_changed', label: 'Password Changes' },
    { value: 'device_added', label: 'Device Changes' }
  ];

  useEffect(() => {
    fetchActivity();
  }, [filter, currentPage]);

  const fetchActivity = async () => {
    setIsLoading(true);
    
    try {
      const params = {
        page: currentPage,
        limit: ITEMS_PER_PAGE,
        action: filter
      };

      const response = await axios.get('/user/activity', { params });
      const { activities: newActivities, pagination } = response.data.data;

      setActivities(newActivities);
      setTotalPages(pagination.totalPages);
      setHasMore(pagination.hasNext);
    } catch (error) {
      console.error('Error fetching activity:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getActivityIcon = (action, severity) => {
    const iconClass = `h-5 w-5 ${
      severity === 'error' ? 'text-error-500' :
      severity === 'warning' ? 'text-warning-500' :
      severity === 'info' ? 'text-primary-500' :
      'text-success-500'
    }`;

    switch (action) {
      case 'login_success':
        return <CheckCircle className={iconClass} />;
      case 'login_failure':
        return <XCircle className={iconClass} />;
      case 'face_training':
        return <Camera className={iconClass} />;
      case 'face_verification':
        return <Shield className={iconClass} />;
      case 'anti_spoofing_check':
        return <Shield className={iconClass} />;
      case 'device_added':
      case 'device_removed':
        return <Smartphone className={iconClass} />;
      case 'profile_updated':
        return <User className={iconClass} />;
      case 'password_changed':
        return <Key className={iconClass} />;
      case 'otp_sent':
      case 'otp_verified':
        return <Shield className={iconClass} />;
      default:
        return <ActivityIcon className={iconClass} />;
    }
  };

  const getActivityTitle = (activity) => {
    switch (activity.action) {
      case 'login_success':
        return 'Successful Login';
      case 'login_failure':
        return 'Failed Login Attempt';
      case 'face_training':
        return 'Face Training Updated';
      case 'face_verification':
        return 'Face Verification';
      case 'anti_spoofing_check':
        return 'Anti-Spoofing Check';
      case 'device_added':
        return 'New Device Added';
      case 'device_removed':
        return 'Device Removed';
      case 'profile_updated':
        return 'Profile Updated';
      case 'password_changed':
        return 'Password Changed';
      case 'otp_sent':
        return 'OTP Sent';
      case 'otp_verified':
        return 'OTP Verified';
      default:
        return activity.action.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
    }
  };

  const getActivityDescription = (activity) => {
    const details = activity.details || {};
    
    switch (activity.action) {
      case 'login_success':
        return `Login from ${details.method === 'full_mfa' ? 'new device' : 'trusted device'}`;
      case 'login_failure':
        return `Failed login: ${details.reason || 'Invalid credentials'}`;
      case 'face_training':
        return `${details.embeddingCount || 0} face images captured`;
      case 'face_verification':
        return `Face match: ${details.result === 'success' ? 'Success' : 'Failed'}`;
      case 'anti_spoofing_check':
        return `Liveness check: ${details.result === 'success' ? 'Passed' : 'Failed'}`;
      case 'device_added':
        return 'Device marked as trusted';
      case 'profile_updated':
        return 'Account information updated';
      case 'password_changed':
        return 'Account password changed';
      case 'otp_sent':
        return 'Verification code sent to email';
      case 'otp_verified':
        return 'Email verification successful';
      default:
        return 'Activity recorded';
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now - date) / (1000 * 60 * 60);

    if (diffInHours < 1) {
      const diffInMinutes = Math.floor((now - date) / (1000 * 60));
      return `${diffInMinutes} minute${diffInMinutes !== 1 ? 's' : ''} ago`;
    } else if (diffInHours < 24) {
      const hours = Math.floor(diffInHours);
      return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
    } else if (diffInHours < 168) { // 7 days
      const days = Math.floor(diffInHours / 24);
      return `${days} day${days !== 1 ? 's' : ''} ago`;
    } else {
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    }
  };

  const getSeverityBadge = (severity) => {
    switch (severity) {
      case 'error':
        return <span className="badge-error">Error</span>;
      case 'warning':
        return <span className="badge-warning">Warning</span>;
      case 'info':
        return <span className="badge-info">Info</span>;
      default:
        return <span className="badge-success">Success</span>;
    }
  };

  const handleFilterChange = (newFilter) => {
    setFilter(newFilter);
    setCurrentPage(1);
  };

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-4">
            <div className="flex items-center">
              <Link
                to="/dashboard"
                className="mr-4 p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
              >
                <ArrowLeft size={20} />
              </Link>
              <h1 className="text-2xl font-bold text-gray-900">Activity Log</h1>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filters */}
        <div className="card mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center">
              <Filter className="h-5 w-5 mr-2" />
              Filter Activity
            </h2>
          </div>
          
          <div className="flex flex-wrap gap-2">
            {filterOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => handleFilterChange(option.value)}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  filter === option.value
                    ? 'bg-primary-100 text-primary-800 border border-primary-200'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-200'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {/* Activity List */}
        <div className="card">
          <div className="card-header">
            <h2 className="text-xl font-semibold text-gray-900">Recent Activity</h2>
            <p className="text-sm text-gray-600">
              Your account activity and security events
            </p>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <LoadingSpinner size="lg" />
            </div>
          ) : activities.length > 0 ? (
            <div className="space-y-4">
              {activities.map((activity, index) => (
                <div key={index} className="flex items-start p-4 bg-gray-50 rounded-lg">
                  <div className="mr-4 mt-1">
                    {getActivityIcon(activity.action, activity.severity)}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="text-sm font-medium text-gray-900">
                        {getActivityTitle(activity)}
                      </h3>
                      <div className="flex items-center space-x-2">
                        {getSeverityBadge(activity.severity)}
                        <span className="text-xs text-gray-500">
                          {formatDate(activity.timestamp)}
                        </span>
                      </div>
                    </div>
                    
                    <p className="text-sm text-gray-600 mb-2">
                      {getActivityDescription(activity)}
                    </p>

                    {/* Additional Details */}
                    {(activity.metadata?.faceMatchScore || activity.metadata?.antiSpoofingScore) && (
                      <div className="flex items-center space-x-4 text-xs text-gray-500">
                        {activity.metadata.faceMatchScore && (
                          <span>
                            Face Match: {(activity.metadata.faceMatchScore * 100).toFixed(1)}%
                          </span>
                        )}
                        {activity.metadata.antiSpoofingScore && (
                          <span>
                            Liveness: {(activity.metadata.antiSpoofingScore * 100).toFixed(1)}%
                          </span>
                        )}
                      </div>
                    )}

                    {/* Location/Device Info */}
                    {activity.details && (
                      <div className="flex items-center space-x-4 text-xs text-gray-500 mt-2">
                        {activity.details.ip && (
                          <span className="flex items-center">
                            <MapPin size={12} className="mr-1" />
                            IP: {activity.details.ip}
                          </span>
                        )}
                        {activity.details.deviceInfo?.browser && (
                          <span className="flex items-center">
                            <Smartphone size={12} className="mr-1" />
                            {activity.details.deviceInfo.browser}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <ActivityIcon className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">No activity found</p>
              <p className="text-sm text-gray-400">
                {filter !== 'all' ? 'Try changing the filter' : 'Your activity will appear here'}
              </p>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-6 border-t border-gray-200">
              <p className="text-sm text-gray-700">
                Page {currentPage} of {totalPages}
              </p>
              <div className="flex space-x-2">
                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <button
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={!hasMore}
                  className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Security Notice */}
        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-blue-900 mb-2 flex items-center">
            <Shield className="h-5 w-5 mr-2" />
            Security Notice
          </h3>
          <p className="text-sm text-blue-800">
            We monitor all account activity for security purposes. If you notice any suspicious 
            activity that you don't recognize, please change your password immediately and 
            review your trusted devices.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Activity;
