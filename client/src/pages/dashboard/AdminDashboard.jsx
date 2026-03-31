import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Shield, 
  Users, 
  Activity, 
  AlertTriangle,
  TrendingUp,
  LogOut,
  BarChart3,
  UserCheck,
  UserX,
  Camera,
  Mail,
  Clock,
  CheckCircle,
  XCircle,
  ChevronRight,
  RefreshCw,
  Eye,
  Calendar,
  MapPin,
  KeyRound
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import axios from 'axios';

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentActivity, setRecentActivity] = useState([]);
  const [recentUsers, setRecentUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, activityRes, usersRes] = await Promise.all([
        axios.get('/admin/stats'),
        axios.get('/admin/logs?limit=15'),
        axios.get('/admin/users?limit=5&sortBy=createdAt&sortOrder=desc')
      ]);

      setStats(statsRes.data.data);
      setRecentActivity(activityRes.data.data.logs);
      setRecentUsers(usersRes.data.data.users);
    } catch (error) {
      console.error('Error fetching admin dashboard data:', error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatRelativeTime = (date) => {
    if (!date) return 'Never';
    const now = new Date();
    const then = new Date(date);
    const diffMs = now - then;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return then.toLocaleDateString();
  };

  const getActivityIcon = (action) => {
    switch (action) {
      case 'login_success':
        return <CheckCircle size={16} className="text-green-500" />;
      case 'login_failure':
        return <XCircle size={16} className="text-red-500" />;
      case 'user_registration':
        return <Users size={16} className="text-blue-500" />;
      case 'face_training':
        return <Camera size={16} className="text-purple-500" />;
      case 'otp_sent':
        return <Mail size={16} className="text-cyan-500" />;
      case 'admin_action':
        return <Shield size={16} className="text-orange-500" />;
      default:
        return <Activity size={16} className="text-gray-500" />;
    }
  };

  const getActivityDescription = (activity) => {
    const userName = activity.userId?.name || 'Unknown User';
    
    switch (activity.action) {
      case 'login_success':
        return `${userName} logged in successfully`;
      case 'login_failure':
        return `Failed login attempt for ${userName}`;
      case 'user_registration':
        return `New user registered: ${userName}`;
      case 'face_training':
        return `${userName} completed face training`;
      case 'otp_sent':
        return `OTP sent to ${userName}`;
      case 'admin_action':
        return `Admin action: ${activity.details?.action || 'Unknown'}`;
      case 'logout':
        return `${userName} logged out`;
      default:
        return `${activity.action.replace(/_/g, ' ')} - ${userName}`;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-blue-600 to-blue-800 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <Shield className="h-10 w-10 mr-4" />
              <div>
                <h1 className="text-2xl font-bold">Admin Dashboard</h1>
                <p className="text-blue-100 text-sm">Multi-Factor Authentication System</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={handleRefresh}
                className={`p-2 bg-blue-500 bg-opacity-30 rounded-lg hover:bg-opacity-50 transition-all ${refreshing ? 'animate-spin' : ''}`}
                title="Refresh Data"
              >
                <RefreshCw size={20} />
              </button>
              <div className="text-right">
                <p className="text-sm font-medium">{user?.name}</p>
                <p className="text-xs text-blue-200 capitalize">{user?.role}</p>
              </div>
              <button
                onClick={logout}
                className="p-2 bg-blue-500 bg-opacity-30 rounded-lg hover:bg-opacity-50 transition-all"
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
            Here's an overview of your authentication system
          </p>
        </div>

        {/* Stats Grid */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {/* Total Users */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">Total Users</p>
                  <p className="text-3xl font-bold text-gray-900 mt-1">{stats.userStats.total}</p>
                  <p className="text-xs text-green-600 mt-2 flex items-center">
                    <TrendingUp size={12} className="mr-1" />
                    {stats.userStats.active} active
                  </p>
                </div>
                <div className="p-4 bg-blue-50 rounded-xl">
                  <Users className="h-8 w-8 text-blue-600" />
                </div>
              </div>
            </div>

            {/* Active Users */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">Active Users</p>
                  <p className="text-3xl font-bold text-gray-900 mt-1">{stats.userStats.active}</p>
                  <p className="text-xs text-red-600 mt-2">
                    {stats.userStats.blocked} blocked
                  </p>
                </div>
                <div className="p-4 bg-green-50 rounded-xl">
                  <UserCheck className="h-8 w-8 text-green-600" />
                </div>
              </div>
            </div>

            {/* Login Success Rate */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">Login Success Rate</p>
                  <p className="text-3xl font-bold text-gray-900 mt-1">{stats.securityStats.loginSuccessRate}%</p>
                  <p className="text-xs text-red-600 mt-2">
                    {stats.securityStats.failedLoginsCount} failed (24h)
                  </p>
                </div>
                <div className="p-4 bg-purple-50 rounded-xl">
                  <TrendingUp className="h-8 w-8 text-purple-600" />
                </div>
              </div>
            </div>

            {/* Face Training */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">Face Training</p>
                  <p className="text-3xl font-bold text-gray-900 mt-1">{stats.userStats.faceTrainingRate}%</p>
                  <p className="text-xs text-blue-600 mt-2">
                    {stats.userStats.withFaceTraining} completed
                  </p>
                </div>
                <div className="p-4 bg-cyan-50 rounded-xl">
                  <Camera className="h-8 w-8 text-cyan-600" />
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Quick Actions */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
              <div className="space-y-3">
                <Link
                  to="/admin/users"
                  className="flex items-center justify-between p-4 rounded-xl border border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition-all group"
                >
                  <div className="flex items-center">
                    <div className="p-2 bg-blue-100 rounded-lg group-hover:bg-blue-200 transition-colors">
                      <Users className="h-5 w-5 text-blue-600" />
                    </div>
                    <div className="ml-3">
                      <p className="text-sm font-medium text-gray-900">User Management</p>
                      <p className="text-xs text-gray-500">Add, edit, delete users</p>
                    </div>
                  </div>
                  <ChevronRight size={18} className="text-gray-400 group-hover:text-blue-600" />
                </Link>

                <Link
                  to="/admin/logs"
                  className="flex items-center justify-between p-4 rounded-xl border border-gray-200 hover:border-green-300 hover:bg-green-50 transition-all group"
                >
                  <div className="flex items-center">
                    <div className="p-2 bg-green-100 rounded-lg group-hover:bg-green-200 transition-colors">
                      <Activity className="h-5 w-5 text-green-600" />
                    </div>
                    <div className="ml-3">
                      <p className="text-sm font-medium text-gray-900">System Logs</p>
                      <p className="text-xs text-gray-500">View login activity</p>
                    </div>
                  </div>
                  <ChevronRight size={18} className="text-gray-400 group-hover:text-green-600" />
                </Link>

                <Link
                  to="/admin/analytics"
                  className="flex items-center justify-between p-4 rounded-xl border border-gray-200 hover:border-purple-300 hover:bg-purple-50 transition-all group"
                >
                  <div className="flex items-center">
                    <div className="p-2 bg-purple-100 rounded-lg group-hover:bg-purple-200 transition-colors">
                      <BarChart3 className="h-5 w-5 text-purple-600" />
                    </div>
                    <div className="ml-3">
                      <p className="text-sm font-medium text-gray-900">Analytics</p>
                      <p className="text-xs text-gray-500">View reports & charts</p>
                    </div>
                  </div>
                  <ChevronRight size={18} className="text-gray-400 group-hover:text-purple-600" />
                </Link>

                <Link
                  to="/admin/password-requests"
                  className="flex items-center justify-between p-4 rounded-xl border border-gray-200 hover:border-red-300 hover:bg-red-50 transition-all group"
                >
                  <div className="flex items-center">
                    <div className="p-2 bg-red-100 rounded-lg group-hover:bg-red-200 transition-colors">
                      <KeyRound className="h-5 w-5 text-red-600" />
                    </div>
                    <div className="ml-3">
                      <p className="text-sm font-medium text-gray-900">Password Reset Requests</p>
                      <p className="text-xs text-gray-500">Review and reset user passwords</p>
                    </div>
                  </div>
                  <ChevronRight size={18} className="text-gray-400 group-hover:text-red-600" />
                </Link>
              </div>
            </div>

            {/* Recent Users */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Recent Users</h3>
                <Link to="/admin/users" className="text-sm text-blue-600 hover:text-blue-700">
                  View All
                </Link>
              </div>
              <div className="space-y-3">
                {recentUsers.map((u, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center">
                      <div className={`h-10 w-10 rounded-full flex items-center justify-center ${
                        u.role === 'admin' ? 'bg-purple-100' : 'bg-blue-100'
                      }`}>
                        <span className={`font-medium ${
                          u.role === 'admin' ? 'text-purple-600' : 'text-blue-600'
                        }`}>
                          {u.name?.charAt(0)?.toUpperCase()}
                        </span>
                      </div>
                      <div className="ml-3">
                        <p className="text-sm font-medium text-gray-900">{u.name}</p>
                        <p className="text-xs text-gray-500">{u.email}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                        u.isBlocked ? 'bg-red-100 text-red-800' :
                        u.isActive ? 'bg-green-100 text-green-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {u.isBlocked ? 'Blocked' : u.isActive ? 'Active' : 'Inactive'}
                      </span>
                      <p className="text-xs text-gray-400 mt-1">
                        {formatRelativeTime(u.createdAt)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* System Health */}
            {stats && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">System Status</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div className="w-3 h-3 bg-green-500 rounded-full mr-3 animate-pulse"></div>
                      <span className="text-sm text-gray-600">Authentication</span>
                    </div>
                    <span className="text-sm font-medium text-green-600">Online</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div className="w-3 h-3 bg-green-500 rounded-full mr-3 animate-pulse"></div>
                      <span className="text-sm text-gray-600">Face Recognition</span>
                    </div>
                    <span className="text-sm font-medium text-green-600">Active</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div className="w-3 h-3 bg-green-500 rounded-full mr-3 animate-pulse"></div>
                      <span className="text-sm text-gray-600">Email Service</span>
                    </div>
                    <span className="text-sm font-medium text-green-600">Ready</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div className={`w-3 h-3 rounded-full mr-3 animate-pulse ${
                        stats.securityStats.suspiciousActivitiesCount > 10 ? 'bg-yellow-500' : 'bg-green-500'
                      }`}></div>
                      <span className="text-sm text-gray-600">Security</span>
                    </div>
                    <span className={`text-sm font-medium ${
                      stats.securityStats.suspiciousActivitiesCount > 10 ? 'text-yellow-600' : 'text-green-600'
                    }`}>
                      {stats.securityStats.suspiciousActivitiesCount > 10 ? 'Monitoring' : 'Secure'}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Recent Activity */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-900">Recent Activity</h3>
                <Link
                  to="/admin/logs"
                  className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                >
                  View All Logs →
                </Link>
              </div>

              {recentActivity.length > 0 ? (
                <div className="space-y-3 max-h-[600px] overflow-y-auto">
                  {recentActivity.map((activity, index) => (
                    <div 
                      key={index} 
                      className={`flex items-start p-4 rounded-xl transition-colors ${
                        activity.action === 'login_failure' ? 'bg-red-50 border border-red-100' :
                        activity.action === 'login_success' ? 'bg-green-50 border border-green-100' :
                        'bg-gray-50 border border-gray-100'
                      }`}
                    >
                      <div className={`p-2 rounded-lg ${
                        activity.action === 'login_failure' ? 'bg-red-100' :
                        activity.action === 'login_success' ? 'bg-green-100' :
                        'bg-gray-100'
                      }`}>
                        {getActivityIcon(activity.action)}
                      </div>
                      <div className="flex-1 ml-4">
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="text-sm font-medium text-gray-900">
                              {getActivityDescription(activity)}
                            </p>
                            <div className="flex items-center mt-1 text-xs text-gray-500 space-x-3">
                              <span className="flex items-center">
                                <Clock size={12} className="mr-1" />
                                {formatDate(activity.timestamp)}
                              </span>
                              {activity.ip && (
                                <span className="flex items-center">
                                  <MapPin size={12} className="mr-1" />
                                  {activity.ip}
                                </span>
                              )}
                            </div>
                          </div>
                          {activity.severity === 'warning' && (
                            <AlertTriangle size={16} className="text-yellow-500" />
                          )}
                          {activity.severity === 'error' && (
                            <AlertTriangle size={16} className="text-red-500" />
                          )}
                        </div>
                        {activity.details && Object.keys(activity.details).length > 0 && (
                          <div className="mt-2 text-xs text-gray-500">
                            {activity.details.reason && (
                              <span className="text-red-600">Reason: {activity.details.reason}</span>
                            )}
                            {activity.details.method && (
                              <span>Method: {activity.details.method}</span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Activity className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">No recent activity</p>
                </div>
              )}
            </div>

            {/* Security Alerts */}
            {stats && stats.securityStats.suspiciousActivitiesCount > 0 && (
              <div className="mt-6 bg-gradient-to-r from-yellow-50 to-orange-50 rounded-xl border border-yellow-200 p-6">
                <h3 className="text-lg font-semibold text-yellow-800 mb-3 flex items-center">
                  <AlertTriangle className="h-5 w-5 mr-2" />
                  Security Alerts
                </h3>
                <p className="text-sm text-yellow-700 mb-4">
                  <strong>{stats.securityStats.suspiciousActivitiesCount}</strong> suspicious activities detected in the last 24 hours.
                  These may include failed login attempts, anti-spoofing blocks, or unusual patterns.
                </p>
                <Link
                  to="/admin/logs?severity=warning"
                  className="inline-flex items-center px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors text-sm font-medium"
                >
                  <Eye size={16} className="mr-2" />
                  Review Alerts
                </Link>
              </div>
            )}

            {/* Failed Logins Summary */}
            {stats && stats.recentFailedLogins && stats.recentFailedLogins.length > 0 && (
              <div className="mt-6 bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <XCircle className="h-5 w-5 mr-2 text-red-500" />
                  Recent Failed Login Attempts
                </h3>
                <div className="space-y-2">
                  {stats.recentFailedLogins.slice(0, 5).map((fail, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-100">
                      <div className="flex items-center">
                        <XCircle className="text-red-500 mr-3" size={18} />
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {fail.userId?.name || 'Unknown User'}
                          </p>
                          <p className="text-xs text-gray-500">
                            {fail.details?.reason || 'Authentication failed'}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs text-gray-500">
                        {formatRelativeTime(fail.timestamp)}
                      </span>
                    </div>
                  ))}
                </div>
                <Link
                  to="/admin/logs?status=failed"
                  className="block text-center text-sm text-red-600 hover:text-red-700 mt-4"
                >
                  View All Failed Logins →
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
