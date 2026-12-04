import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Snackbar,
  Alert,
  Divider
} from '@mui/material';
import { DashboardOutlined, ConfirmationNumberOutlined, AssessmentOutlined, PeopleAltOutlined, ReceiptLongOutlined, SupportAgentOutlined } from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { adminService } from '../services/adminService';
import { logService } from '../services/logService';
import AdminAccountHeader from '../components/admin/AdminAccountHeader';
import AdminStatCards from '../components/admin/AdminStatCards';
import UsersTable from '../components/admin/UsersTable';
import CreateUserModal from '../components/admin/CreateUserModal';
import EditUserModal from '../components/admin/EditUserModal';
import ResetPasswordModal from '../components/admin/ResetPasswordModal';
import SystemLogsTable from '../components/admin/SystemLogsTable';
import AdminTicketsTab from '../components/admin/AdminTicketsTab';
import AdminReportsTab from '../components/admin/AdminReportsTab';
import LoadingState from '../components/common/LoadingState';
import ConfirmationDialog from '../components/common/ConfirmationDialog';
import Button from '../components/common/Button';
import './AdminDashboardPage.css';

const TABS = ['Overview', 'Tickets', 'Reports', 'Manage Users', 'Audit Trail Logs'];
const NAV_ICONS = [DashboardOutlined, ConfirmationNumberOutlined, AssessmentOutlined, PeopleAltOutlined, ReceiptLongOutlined];

const AdminDashboardPage = () => {
  const { user, logout } = useAuth();

  const [activeTab, setActiveTab] = useState(0);

  // Overview and user data state
  const [stats, setStats] = useState({ totalUsers: 0, totalTechnicians: 0, openTickets: 0, closedTickets: 0 });
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Audit Trail Logs tab dedicated state
  const [systemLogs, setSystemLogs] = useState([]);
  const [systemLogsTotal, setSystemLogsTotal] = useState(0);
  const [systemLogsPage, setSystemLogsPage] = useState(0);
  const [systemLogsPageSize, setSystemLogsPageSize] = useState(20);
  const [systemLogsSearchInput, setSystemLogsSearchInput] = useState('');
  const [systemLogsSearch, setSystemLogsSearch] = useState('');
  const [systemLogsGroup, setSystemLogsGroup] = useState('');
  const [systemLogsLoading, setSystemLogsLoading] = useState(false);
  const [systemLogsError, setSystemLogsError] = useState('');

  const handleGroupChange = (newGroup) => {
    setSystemLogsGroup(newGroup);
    setSystemLogsPage(0);
  };

  // Modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [resetUser, setResetUser] = useState(null);
  const [toggleUser, setToggleUser] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [createError, setCreateError] = useState('');
  const [editError, setEditError] = useState('');
  const [resetError, setResetError] = useState('');

  // Toast state
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  const showToast = (message, severity = 'success') => {
    setSnackbar({ open: true, message, severity });
  };

  // Load dashboard overview data from real API endpoints
  const loadData = async (initial = false) => {
    if (initial) setLoading(true);
    try {
      const [overviewStats, allUsers, recentLogs] = await Promise.all([
        adminService.getOverviewStats(),
        adminService.getAllUsers(),
        adminService.getSystemLogs({ group: 'tickets', pageSize: 5 })
      ]);
      setStats(overviewStats);
      setUsers(allUsers);
      setLogs(recentLogs);
    } catch (err) {
      showToast('Failed to load admin dashboard: ' + err.message, 'error');
    } finally {
      if (initial) setLoading(false);
    }
  };

  useEffect(() => {
    loadData(true);
  }, []);

  // 400ms debounce on search input -> resets to page 1
  useEffect(() => {
    const handler = setTimeout(() => {
      setSystemLogsSearch(systemLogsSearchInput);
      setSystemLogsPage(0);
    }, 400);

    return () => clearTimeout(handler);
  }, [systemLogsSearchInput]);

  // Fetch paginated audit logs for Audit Trail Logs tab
  const fetchSystemLogs = async () => {
    setSystemLogsLoading(true);
    setSystemLogsError('');
    try {
      const data = await logService.getLogs({
        page: systemLogsPage + 1,
        pageSize: systemLogsPageSize,
        search: systemLogsSearch,
        group: systemLogsGroup || undefined
      });
      setSystemLogs(data.logs || []);
      setSystemLogsTotal(data.total || 0);
    } catch (err) {
      setSystemLogsError(err.message || 'Failed to fetch audit logs.');
    } finally {
      setSystemLogsLoading(false);
    }
  };

  // Trigger logs fetch when tab opens, search changes, group changes, or page/pageSize changes
  useEffect(() => {
    if (activeTab === 4) {
      fetchSystemLogs();
    }
  }, [activeTab, systemLogsPage, systemLogsPageSize, systemLogsSearch, systemLogsGroup]);

  // Create User submit (POST /api/users)
  const handleCreateUser = async (formData) => {
    setSubmitting(true);
    setCreateError('');
    try {
      await adminService.createUser(formData);
      setCreateOpen(false);
      showToast(`User account "${formData.username}" created successfully.`, 'success');
      await loadData();
      if (activeTab === 4) fetchSystemLogs();
    } catch (err) {
      setCreateError(err.message || 'Failed to create user account.');
    } finally {
      setSubmitting(false);
    }
  };

  // Edit User submit (PATCH /api/users/:id)
  const handleEditUser = async (userId, updateData) => {
    setSubmitting(true);
    setEditError('');
    try {
      const res = await adminService.updateUser(userId, updateData);
      setEditUser(null);
      if (res.releasedTickets > 0) {
        showToast(
          `User updated successfully. ${res.releasedTickets} open ticket${res.releasedTickets === 1 ? '' : 's'} returned to the queue.`,
          'success'
        );
      } else {
        showToast('User updated successfully.', 'success');
      }
      await loadData();
      if (activeTab === 4) fetchSystemLogs();
    } catch (err) {
      setEditError(err.message || 'Failed to update user.');
    } finally {
      setSubmitting(false);
    }
  };

  // Reset Password submit (POST /api/users/:id/reset-password)
  const handleResetPassword = async (userId, temporaryPassword) => {
    setSubmitting(true);
    setResetError('');
    try {
      await adminService.resetPassword(userId, temporaryPassword);
      setResetUser(null);
      showToast(
        `Temporary password reset for "${resetUser?.username}". The user must change it at next login.`,
        'success'
      );
      await loadData();
      if (activeTab === 4) fetchSystemLogs();
    } catch (err) {
      setResetError(err.message || 'Failed to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  // Toggle Status Confirmation (PATCH /api/users/:id/status)
  const handleToggleStatus = async () => {
    if (!toggleUser) return;
    setSubmitting(true);
    try {
      const nextActiveState = !toggleUser.is_active;
      const res = await adminService.setUserActive(toggleUser.id, nextActiveState);
      setToggleUser(null);
      if (!nextActiveState && res.releasedTickets > 0) {
        showToast(
          `Account deactivated. ${res.releasedTickets} open ticket${res.releasedTickets === 1 ? '' : 's'} returned to the queue.`,
          'info'
        );
      } else {
        showToast(res.message || (nextActiveState ? 'Account reactivated.' : 'Account deactivated.'), 'info');
      }
      await loadData();
      if (activeTab === 4) fetchSystemLogs();
    } catch (err) {
      showToast(err.message || 'Failed to update user status.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const isDeactivating = Boolean(toggleUser?.is_active);

  const getConfirmationMessage = () => {
    if (!toggleUser) return '';
    if (isDeactivating) {
      if (toggleUser.role === 'technician') {
        return `Are you sure you want to deactivate "${toggleUser.full_name}"? Their open tickets will return to the queue.`;
      }
      return `Are you sure you want to deactivate "${toggleUser.full_name}"? They will no longer be able to log in.`;
    }
    return `Are you sure you want to reactivate "${toggleUser.full_name}"? They will regain access to the system.`;
  };

  return (
    <Box className="admin-layout">
      <Box component="aside" className="admin-sidebar">
        <Box className="admin-sidebar-brand">
          <SupportAgentOutlined className="admin-sidebar-brand-icon" aria-hidden="true" />
          <Box>
            <Typography className="admin-sidebar-brand-name">IT Help Desk</Typography>
            <Typography className="admin-sidebar-brand-subtitle">Employee Support Portal</Typography>
          </Box>
        </Box>
        <Box component="nav" className="admin-sidebar-nav" aria-label="Admin sections">
          {TABS.map((tab, index) => {
            const Icon = NAV_ICONS[index];
            return (
              <Box
                key={tab}
                component="button"
                type="button"
                className={`admin-nav-item${activeTab === index ? ' is-active' : ''}`}
                aria-current={activeTab === index ? 'page' : undefined}
                onClick={() => setActiveTab(index)}
              >
                <Icon aria-hidden="true" />
                <span>{tab}</span>
              </Box>
            );
          })}
        </Box>
      </Box>

      <Box className="admin-main">
        <AdminAccountHeader user={user} onLogout={() => logout('/login')} />
        <Box component="main" className="admin-workspace">
        {/* Admin Section Header */}
        <Box className="admin-page-heading">
          <Box>
            <Typography component="h1" className="admin-page-title">
              System Administration
            </Typography>
            <Typography className="admin-page-description">
              Manage user accounts, monitor ticket activity, and review audit trail logs.
            </Typography>
          </Box>
        </Box>

        {loading ? (
          <LoadingState message="Loading admin dashboard..." minHeight={260} />
        ) : (
          <>
            {/* ── SECTION: OVERVIEW ── */}
            {activeTab === 0 && (
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700, color: 'text.primary', mb: 2.5 }}>
                  System Overview
                </Typography>
                <AdminStatCards stats={stats} />

                <Divider sx={{ my: 4 }} />

                {/* Recent Ticket Activity Preview */}
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="h6" sx={{ fontWeight: 700, color: 'text.primary' }}>
                    Recent Ticket Activity
                  </Typography>
                  <Button
                    variant="text"
                    color="primary"
                    size="small"
                    onClick={() => setActiveTab(4)}
                    sx={{ fontWeight: 600 }}
                  >
                    View all logs
                  </Button>
                </Box>
                <SystemLogsTable logs={logs.slice(0, 5)} isPreview={true} />
              </Box>
            )}

            {/* ── SECTION: TICKETS (READ-ONLY) ── */}
            {activeTab === 1 && (
              <AdminTicketsTab
                currentUserId={user?.id}
                onShowToast={showToast}
              />
            )}

            {/* ── SECTION: REPORTS (READ-ONLY) ── */}
            {activeTab === 2 && (
              <AdminReportsTab onShowToast={showToast} />
            )}

            {/* ── SECTION: MANAGE USERS ── */}
            {activeTab === 3 && (
              <Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 700, color: 'text.primary', mb: 0.5 }}>
                      Manage User Accounts
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      All accounts are created by Admin. No self-registration is permitted.
                    </Typography>
                  </Box>
                  <Button
                    variant="contained"
                    color="primary"
                    onClick={() => { setCreateError(''); setCreateOpen(true); }}
                    sx={{
                      bgcolor: '#7C3AED',
                      px: 2.5,
                      '&:hover': { bgcolor: '#6D28D9' }
                    }}
                  >
                    + Create New User
                  </Button>
                </Box>

                <UsersTable
                  users={users}
                  currentUserId={user?.id}
                  onEdit={(u) => { setEditError(''); setEditUser(u); }}
                  onResetPassword={(u) => { setResetError(''); setResetUser(u); }}
                  onToggleStatus={(u) => setToggleUser(u)}
                />
              </Box>
            )}

            {/* ── SECTION: SYSTEM LOGS ── */}
            {activeTab === 4 && (
              <Box>
                <Box sx={{ mb: 3 }}>
                  <Typography variant="h6" sx={{ fontWeight: 700, color: 'text.primary', mb: 0.5 }}>
                    Audit Trail Logs
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Read-only audit trail of system actions, authentication events, and ticket modifications.
                  </Typography>
                </Box>
                <SystemLogsTable
                  logs={systemLogs}
                  total={systemLogsTotal}
                  page={systemLogsPage}
                  pageSize={systemLogsPageSize}
                  onPageChange={(newPage) => setSystemLogsPage(newPage)}
                  onRowsPerPageChange={(newPageSize) => {
                    setSystemLogsPageSize(newPageSize);
                    setSystemLogsPage(0);
                  }}
                  searchValue={systemLogsSearchInput}
                  onSearchChange={(val) => setSystemLogsSearchInput(val)}
                  groupValue={systemLogsGroup}
                  onGroupChange={handleGroupChange}
                  onRefresh={fetchSystemLogs}
                  loading={systemLogsLoading}
                  error={systemLogsError}
                />
              </Box>
            )}
          </>
        )}
        </Box>
      </Box>

      {/* ── MODALS ── */}
      <CreateUserModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSubmit={handleCreateUser}
        submitting={submitting}
        serverError={createError}
      />

      {editUser && (
        <EditUserModal
          open={Boolean(editUser)}
          onClose={() => setEditUser(null)}
          onSubmit={handleEditUser}
          user={editUser}
          isCurrentAdmin={editUser.id === user?.id}
          submitting={submitting}
          serverError={editError}
        />
      )}

      {resetUser && (
        <ResetPasswordModal
          open={Boolean(resetUser)}
          onClose={() => setResetUser(null)}
          onSubmit={handleResetPassword}
          user={resetUser}
          submitting={submitting}
          serverError={resetError}
        />
      )}

      <ConfirmationDialog
        className="admin-dialog"
        open={Boolean(toggleUser)}
        title={isDeactivating ? 'Deactivate User Account' : 'Reactivate User Account'}
        message={getConfirmationMessage()}
        confirmText={isDeactivating ? 'Deactivate' : 'Reactivate'}
        confirmColor={isDeactivating ? 'error' : 'success'}
        onConfirm={handleToggleStatus}
        onCancel={() => setToggleUser(null)}
        loading={submitting}
      />

      {/* Toast Feedback */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: '100%', borderRadius: '8px' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default AdminDashboardPage;
