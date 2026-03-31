import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, KeyRound, Mail, User, Clock, AlertTriangle, RefreshCw } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const PasswordRequests = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/admin/password-requests?limit=50');
      if (res.data.success) {
        setRequests(res.data.data.requests || []);
      }
    } catch (error) {
      toast.error('Failed to load password reset requests');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const openResetModal = (request) => {
    if (!request.userId) {
      toast.error('User record not found for this request');
      return;
    }
    setSelectedRequest(request);
    setNewPassword('');
    setShowModal(true);
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!selectedRequest?.userId?._id) return;
    if (!newPassword || newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    try {
      setUpdatingId(selectedRequest._id);
      await axios.put(`/admin/users/${selectedRequest.userId._id}/password`, {
        newPassword
      });
      toast.success('Password updated and emailed to user');
      setShowModal(false);
      setSelectedRequest(null);
      setNewPassword('');
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to update user password';
      toast.error(msg);
    } finally {
      setUpdatingId(null);
    }
  };

  const formatDate = (date) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleString();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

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
              <h1 className="text-2xl font-bold text-gray-900 flex items-center">
                <KeyRound className="h-6 w-6 text-primary-600 mr-2" />
                Password Reset Requests
              </h1>
            </div>
            <button
              onClick={fetchRequests}
              className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg"
              title="Refresh"
            >
              <RefreshCw size={20} />
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b bg-gray-50 flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">
                These are user requests asking the admin to reset their password. When you reset from here,
                the new password will be emailed to the user.
              </p>
            </div>
            <div className="flex items-center text-sm text-gray-500">
              <AlertTriangle className="h-4 w-4 text-yellow-500 mr-1" />
              Handle carefully
            </div>
          </div>

          {requests.length === 0 ? (
            <div className="text-center py-12">
              <KeyRound className="mx-auto h-12 w-12 text-gray-300 mb-3" />
              <h3 className="text-sm font-medium text-gray-900">No password reset requests</h3>
              <p className="mt-1 text-sm text-gray-500">
                Users can submit requests from the \"Forgot Password\" page on the login screen.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      User
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Requested At
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      User Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {requests.map((req) => (
                    <tr key={req._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="h-9 w-9 rounded-full bg-blue-100 flex items-center justify-center">
                            <span className="text-sm font-medium text-blue-600">
                              {req.userId?.name?.charAt(0)?.toUpperCase() || '?'}
                            </span>
                          </div>
                          <div className="ml-3">
                            <div className="flex items-center text-sm font-medium text-gray-900">
                              <User className="h-3 w-3 text-gray-400 mr-1" />
                              {req.userId?.name || 'Unknown User'}
                            </div>
                            <div className="flex items-center text-xs text-gray-500">
                              <Mail className="h-3 w-3 text-gray-400 mr-1" />
                              {req.userId?.email || 'N/A'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center text-sm text-gray-500">
                          <Clock className="h-4 w-4 mr-1" />
                          {formatDate(req.timestamp)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <div className="space-y-1">
                          <span
                            className={`inline-flex px-2 py-0.5 text-xs font-medium rounded-full ${
                              req.userId?.isBlocked
                                ? 'bg-red-100 text-red-800'
                                : req.userId?.isActive
                                ? 'bg-green-100 text-green-800'
                                : 'bg-gray-100 text-gray-800'
                            }`}
                          >
                            {req.userId?.isBlocked
                              ? 'Blocked'
                              : req.userId?.isActive
                              ? 'Active'
                              : 'Inactive'}
                          </span>
                          <div className="text-xs text-gray-400">
                            Created: {formatDate(req.userId?.createdAt)}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <button
                          disabled={!req.userId || updatingId === req._id}
                          onClick={() => openResetModal(req)}
                          className="inline-flex items-center px-3 py-1.5 border border-primary-500 text-primary-600 rounded-lg hover:bg-primary-50 disabled:opacity-50"
                        >
                          {updatingId === req._id ? (
                            <>
                              <LoadingSpinner size="sm" className="mr-2" />
                              Updating...
                            </>
                          ) : (
                            <>
                              <KeyRound className="h-4 w-4 mr-1" />
                              Set New Password
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Reset password modal */}
      {showModal && selectedRequest && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full">
            <div className="p-6 border-b">
              <h2 className="text-xl font-bold flex items-center">
                <KeyRound className="h-5 w-5 text-primary-600 mr-2" />
                Reset Password for {selectedRequest.userId?.name}
              </h2>
              <p className="text-xs text-gray-500 mt-1">
                This will update the user&apos;s password and send the new password to their registered email.
              </p>
            </div>
            <form onSubmit={handleResetPassword} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  New Temporary Password
                </label>
                <input
                  type="text"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  placeholder="e.g. User@1234"
                  minLength={6}
                  required
                />
                <p className="mt-1 text-xs text-gray-500">
                  Share this only via email; ask the user to change it after login.
                </p>
              </div>
              <div className="flex space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setSelectedRequest(null);
                    setNewPassword('');
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updatingId === selectedRequest._id}
                  className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 flex items-center justify-center"
                >
                  {updatingId === selectedRequest._id ? (
                    <LoadingSpinner size="sm" />
                  ) : (
                    'Update & Email Password'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PasswordRequests;


