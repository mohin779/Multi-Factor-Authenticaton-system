import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  ArrowLeft, Activity, Search, Filter, RefreshCw, Download,
  CheckCircle, XCircle, UserPlus, Camera, Mail, Shield, 
  LogIn, LogOut, AlertTriangle, Clock, MapPin, Monitor,
  ChevronLeft, ChevronRight, Calendar
} from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const SystemLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loginActivity, setLoginActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('logins');
  const [filters, setFilters] = useState({
    action: 'all',
    severity: 'all',
    status: 'all',
    search: ''
  });
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    total: 0
  });
  const [stats, setStats] = useState({
    totalLogins: 0,
    successfulLogins: 0,
    failedLogins: 0,
    todayLogins: 0
  });

  useEffect(() => {
    if (activeTab === 'logins') {
      fetchLoginActivity();
    } else {
      fetchLogs();
    }
  }, [activeTab, pagination.currentPage, filters]);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await axios.get('/admin/stats');
      if (response.data.success) {
        const data = response.data.data;
        setStats({
          totalLogins: (data.securityStats.failedLoginsCount || 0) + 
                       Math.round((data.securityStats.failedLoginsCount || 0) * 
                       (data.securityStats.loginSuccessRate / (100 - data.securityStats.loginSuccessRate || 1))),
          successfulLogins: Math.round((data.securityStats.failedLoginsCount || 0) * 
                            (data.securityStats.loginSuccessRate / (100 - data.securityStats.loginSuccessRate || 1))),
          failedLogins: data.securityStats.failedLoginsCount || 0,
          todayLogins: data.recentFailedLogins?.length || 0
        });
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const fetchLoginActivity = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/admin/login-activity', {
        params: {
          page: pagination.currentPage,
          limit: 30,
          status: filters.status
        }
      });
      
      if (response.data.success) {
        setLoginActivity(response.data.data.activities);
        setPagination(prev => ({
          ...prev,
          totalPages: response.data.data.pagination.totalPages,
          total: response.data.data.pagination.total
        }));
      }
    } catch (error) {
      toast.error('Failed to fetch login activity');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/admin/logs', {
        params: {
          page: pagination.currentPage,
          limit: 30,
          action: filters.action !== 'all' ? filters.action : undefined,
          severity: filters.severity !== 'all' ? filters.severity : undefined
        }
      });
      
      if (response.data.success) {
        setLogs(response.data.data.logs);
        setPagination(prev => ({
          ...prev,
          totalPages: response.data.data.pagination.totalPages,
          total: response.data.data.pagination.totalLogs
        }));
      }
    } catch (error) {
      toast.error('Failed to fetch logs');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const formatRelativeTime = (date) => {
    if (!date) return 'N/A';
    const now = new Date();
    const then = new Date(date);
    const diffMs = now - then;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min ago`;
    if (diffHours < 24) return `${diffHours} hr ago`;
    if (diffDays < 7) return `${diffDays} days ago`;
    return then.toLocaleDateString();
  };

  const getActionIcon = (action) => {
    const iconClass = "w-5 h-5";
    switch (action) {
      case 'login_success':
        return <CheckCircle className={`${iconClass} text-green-500`} />;
      case 'login_failure':
        return <XCircle className={`${iconClass} text-red-500`} />;
      case 'user_registration':
        return <UserPlus className={`${iconClass} text-blue-500`} />;
      case 'face_training':
        return <Camera className={`${iconClass} text-purple-500`} />;
      case 'face_verification':
        return <Camera className={`${iconClass} text-indigo-500`} />;
      case 'otp_sent':
      case 'otp_verified':
        return <Mail className={`${iconClass} text-cyan-500`} />;
      case 'logout':
        return <LogOut className={`${iconClass} text-gray-500`} />;
      case 'admin_action':
        return <Shield className={`${iconClass} text-orange-500`} />;
      case 'account_locked':
      case 'account_unlocked':
        return <Shield className={`${iconClass} text-yellow-500`} />;
      case 'anti_spoofing_check':
        return <AlertTriangle className={`${iconClass} text-red-500`} />;
      default:
        return <Activity className={`${iconClass} text-gray-500`} />;
    }
  };

  const getActionLabel = (action) => {
    const labels = {
      'login_success': 'Successful Login',
      'login_failure': 'Failed Login',
      'user_registration': 'New Registration',
      'face_training': 'Face Training',
      'face_verification': 'Face Verification',
      'otp_sent': 'OTP Sent',
      'otp_verified': 'OTP Verified',
      'logout': 'Logout',
      'admin_action': 'Admin Action',
      'account_locked': 'Account Locked',
      'account_unlocked': 'Account Unlocked',
      'anti_spoofing_check': 'Anti-Spoofing Alert',
      'device_added': 'Device Added'
    };
    return labels[action] || action.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const getSeverityBadge = (severity) => {
    const styles = {
      'info': 'bg-blue-100 text-blue-800',
      'warning': 'bg-yellow-100 text-yellow-800',
      'error': 'bg-red-100 text-red-800'
    };
    return (
      <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${styles[severity] || styles.info}`}>
        {severity}
      </span>
    );
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= pagination.totalPages) {
      setPagination(prev => ({ ...prev, currentPage: newPage }));
    }
  };

  const exportLogs = () => {
    const dataToExport = activeTab === 'logins' ? loginActivity : logs;
    const csvContent = "data:text/csv;charset=utf-8," 
      + "Timestamp,User,Email,Action,Severity,IP Address,Details\n"
      + dataToExport.map(log => {
          return `"${formatDate(log.timestamp)}","${log.userId?.name || 'N/A'}","${log.userId?.email || 'N/A'}","${getActionLabel(log.action)}","${log.severity}","${log.ip || 'N/A'}","${JSON.stringify(log.details || {}).replace(/"/g, '""')}"`;
        }).join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `system_logs_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Logs exported successfully');
  };

  const filteredLoginActivity = loginActivity.filter(activity => {
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      const userName = activity.userId?.name?.toLowerCase() || '';
      const userEmail = activity.userId?.email?.toLowerCase() || '';
      return userName.includes(searchLower) || userEmail.includes(searchLower);
    }
    return true;
  });

  const filteredLogs = logs.filter(log => {
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      const userName = log.userId?.name?.toLowerCase() || '';
      const userEmail = log.userId?.email?.toLowerCase() || '';
      return userName.includes(searchLower) || userEmail.includes(searchLower);
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-4">
            <div className="flex items-center">
              <Link
                to="/admin"
                className="mr-4 p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
              >
                <ArrowLeft size={20} />
              </Link>
              <h1 className="text-2xl font-bold text-gray-900">System Logs & Activity</h1>
            </div>
            <div className="flex items-center space-x-3">
              <button
                onClick={() => activeTab === 'logins' ? fetchLoginActivity() : fetchLogs()}
                className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg"
                title="Refresh"
              >
                <RefreshCw size={20} />
              </button>
              <button
                onClick={exportLogs}
                className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                <Download size={18} className="mr-2" />
                Export
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <LogIn className="h-5 w-5 text-blue-600" />
              </div>
              <div className="ml-3">
                <p className="text-sm text-gray-500">Total Login Events</p>
                <p className="text-xl font-bold text-gray-900">{pagination.total || 0}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <CheckCircle className="h-5 w-5 text-green-600" />
              </div>
              <div className="ml-3">
                <p className="text-sm text-gray-500">Successful Logins</p>
                <p className="text-xl font-bold text-green-600">
                  {loginActivity.filter(a => a.action === 'login_success').length}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center">
              <div className="p-2 bg-red-100 rounded-lg">
                <XCircle className="h-5 w-5 text-red-600" />
              </div>
              <div className="ml-3">
                <p className="text-sm text-gray-500">Failed Logins</p>
                <p className="text-xl font-bold text-red-600">
                  {loginActivity.filter(a => a.action === 'login_failure').length}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <AlertTriangle className="h-5 w-5 text-yellow-600" />
              </div>
              <div className="ml-3">
                <p className="text-sm text-gray-500">Security Alerts</p>
                <p className="text-xl font-bold text-yellow-600">
                  {logs.filter(l => l.severity === 'warning' || l.severity === 'error').length}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-lg shadow mb-6">
          <div className="border-b">
            <nav className="flex -mb-px">
              <button
                onClick={() => {
                  setActiveTab('logins');
                  setPagination(prev => ({ ...prev, currentPage: 1 }));
                }}
                className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === 'logins'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <LogIn className="inline-block mr-2" size={18} />
                Login Activity
              </button>
              <button
                onClick={() => {
                  setActiveTab('all');
                  setPagination(prev => ({ ...prev, currentPage: 1 }));
                }}
                className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === 'all'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <Activity className="inline-block mr-2" size={18} />
                All System Logs
              </button>
            </nav>
          </div>

          {/* Filters */}
          <div className="p-4 border-b bg-gray-50">
            <div className="flex flex-wrap gap-4">
              <div className="flex-1 min-w-[200px]">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                  <input
                    type="text"
                    placeholder="Search by user name or email..."
                    value={filters.search}
                    onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
              
              {activeTab === 'logins' && (
                <select
                  value={filters.status}
                  onChange={(e) => {
                    setFilters({ ...filters, status: e.target.value });
                    setPagination(prev => ({ ...prev, currentPage: 1 }));
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Logins</option>
                  <option value="success">Successful Only</option>
                  <option value="failed">Failed Only</option>
                </select>
              )}

              {activeTab === 'all' && (
                <>
                  <select
                    value={filters.action}
                    onChange={(e) => {
                      setFilters({ ...filters, action: e.target.value });
                      setPagination(prev => ({ ...prev, currentPage: 1 }));
                    }}
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="all">All Actions</option>
                    <option value="login_success">Login Success</option>
                    <option value="login_failure">Login Failure</option>
                    <option value="user_registration">Registration</option>
                    <option value="face_training">Face Training</option>
                    <option value="otp_sent">OTP Sent</option>
                    <option value="admin_action">Admin Action</option>
                  </select>

                  <select
                    value={filters.severity}
                    onChange={(e) => {
                      setFilters({ ...filters, severity: e.target.value });
                      setPagination(prev => ({ ...prev, currentPage: 1 }));
                    }}
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="all">All Severity</option>
                    <option value="info">Info</option>
                    <option value="warning">Warning</option>
                    <option value="error">Error</option>
                  </select>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Logs List */}
        {loading ? (
          <div className="flex justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            {activeTab === 'logins' ? (
              /* Login Activity Table */
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Time</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">IP Address</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Details</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredLoginActivity.map((activity, index) => (
                      <tr key={index} className={`hover:bg-gray-50 ${
                        activity.action === 'login_failure' ? 'bg-red-50' : ''
                      }`}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            {activity.action === 'login_success' ? (
                              <div className="flex items-center">
                                <CheckCircle className="text-green-500 mr-2" size={20} />
                                <span className="text-sm font-medium text-green-700">Success</span>
                              </div>
                            ) : (
                              <div className="flex items-center">
                                <XCircle className="text-red-500 mr-2" size={20} />
                                <span className="text-sm font-medium text-red-700">Failed</span>
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="h-8 w-8 bg-gray-100 rounded-full flex items-center justify-center">
                              <span className="text-sm font-medium text-gray-600">
                                {activity.userId?.name?.charAt(0)?.toUpperCase() || '?'}
                              </span>
                            </div>
                            <div className="ml-3">
                              <p className="text-sm font-medium text-gray-900">
                                {activity.userId?.name || 'Unknown User'}
                              </p>
                              <p className="text-xs text-gray-500">
                                {activity.userId?.email || 'N/A'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center text-sm text-gray-500">
                            <Clock size={14} className="mr-1" />
                            <div>
                              <p>{formatRelativeTime(activity.timestamp)}</p>
                              <p className="text-xs text-gray-400">{formatDate(activity.timestamp)}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center text-sm text-gray-500">
                            <MapPin size={14} className="mr-1" />
                            {activity.ip || 'N/A'}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm text-gray-500 max-w-xs">
                            {activity.action === 'login_failure' && activity.details?.reason && (
                              <span className="text-red-600">
                                Reason: {activity.details.reason}
                              </span>
                            )}
                            {activity.metadata?.faceMatchScore !== undefined && (
                              <span className="block">
                                Face Match: {(activity.metadata.faceMatchScore * 100).toFixed(1)}%
                              </span>
                            )}
                            {activity.details?.method && (
                              <span className="block text-gray-400">
                                Method: {activity.details.method}
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              /* All Logs Table */
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Time</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Severity</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">IP Address</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Details</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredLogs.map((log, index) => (
                      <tr key={index} className={`hover:bg-gray-50 ${
                        log.severity === 'warning' ? 'bg-yellow-50' : 
                        log.severity === 'error' ? 'bg-red-50' : ''
                      }`}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            {getActionIcon(log.action)}
                            <span className="ml-2 text-sm font-medium text-gray-900">
                              {getActionLabel(log.action)}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="h-8 w-8 bg-gray-100 rounded-full flex items-center justify-center">
                              <span className="text-sm font-medium text-gray-600">
                                {log.userId?.name?.charAt(0)?.toUpperCase() || '?'}
                              </span>
                            </div>
                            <div className="ml-3">
                              <p className="text-sm font-medium text-gray-900">
                                {log.userId?.name || 'System'}
                              </p>
                              <p className="text-xs text-gray-500">
                                {log.userId?.email || ''}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center text-sm text-gray-500">
                            <Clock size={14} className="mr-1" />
                            <div>
                              <p>{formatRelativeTime(log.timestamp)}</p>
                              <p className="text-xs text-gray-400">{formatDate(log.timestamp)}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getSeverityBadge(log.severity)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center text-sm text-gray-500">
                            <MapPin size={14} className="mr-1" />
                            {log.ip || 'N/A'}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm text-gray-500 max-w-xs truncate">
                            {log.details && Object.keys(log.details).length > 0 && (
                              <span title={JSON.stringify(log.details, null, 2)}>
                                {Object.entries(log.details).slice(0, 2).map(([key, value]) => (
                                  <span key={key} className="block text-xs">
                                    {key}: {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                                  </span>
                                ))}
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Empty State */}
            {((activeTab === 'logins' && filteredLoginActivity.length === 0) || 
              (activeTab === 'all' && filteredLogs.length === 0)) && (
              <div className="text-center py-12">
                <Activity className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">No logs found</h3>
                <p className="mt-1 text-sm text-gray-500">
                  {filters.search ? 'Try adjusting your search or filters.' : 'No activity recorded yet.'}
                </p>
              </div>
            )}

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="px-6 py-4 border-t bg-gray-50 flex items-center justify-between">
                <p className="text-sm text-gray-500">
                  Page {pagination.currentPage} of {pagination.totalPages} ({pagination.total} total records)
                </p>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handlePageChange(pagination.currentPage - 1)}
                    disabled={pagination.currentPage === 1}
                    className="p-2 border rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  
                  {/* Page Numbers */}
                  {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                    let pageNum;
                    if (pagination.totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (pagination.currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (pagination.currentPage >= pagination.totalPages - 2) {
                      pageNum = pagination.totalPages - 4 + i;
                    } else {
                      pageNum = pagination.currentPage - 2 + i;
                    }
                    
                    return (
                      <button
                        key={pageNum}
                        onClick={() => handlePageChange(pageNum)}
                        className={`px-3 py-1 border rounded-lg ${
                          pagination.currentPage === pageNum
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'hover:bg-gray-100'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                  
                  <button
                    onClick={() => handlePageChange(pagination.currentPage + 1)}
                    disabled={pagination.currentPage === pagination.totalPages}
                    className="p-2 border rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SystemLogs;
