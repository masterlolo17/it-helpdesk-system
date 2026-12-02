import React, { useState } from 'react';
import { Box, Snackbar, Alert, Typography } from '@mui/material';
import SupportAgentOutlinedIcon from '@mui/icons-material/SupportAgentOutlined';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from '../context/RouterContext';
import LoginForm from '../components/auth/LoginForm';
import ForceChangePasswordForm from '../components/auth/ForceChangePasswordForm';
import './LoginPage.css';

const LoginPage = ({ portal = 'user' }) => {
  const { user, login, changePassword, authError } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'info' });

  // Handle Login submission with role-based routing feedback
  const handleLoginSubmit = async (username, password, portalValue) => {
    setLoading(true);
    try {
      const loggedUser = await login(username, password, portalValue || portal);
      const mustChange = Boolean(loggedUser && (loggedUser.mustChangePassword || loggedUser.must_change_password));
      if (mustChange) {
        setSnackbar({
          open: true,
          message: 'First login detected. Please update your temporary password.',
          severity: 'warning'
        });
      } else {
        const role = loggedUser?.role;
        const targetRoute = role === 'admin'
          ? '/admin'
          : role === 'technician'
          ? '/technician'
          : '/dashboard';

        const targetDashboard = role === 'admin'
          ? 'Admin Dashboard'
          : role === 'technician'
          ? 'Technician Dashboard'
          : 'End User Dashboard';

        setSnackbar({
          open: true,
          message: `Login successful! Redirecting to ${targetDashboard}...`,
          severity: 'success'
        });
        navigate(targetRoute);
      }
    } catch (err) {
      // Error handled by AuthContext and passed via authError
    } finally {
      setLoading(false);
    }
  };

  // Handle Force Change Password submission
  const handlePasswordChangeSubmit = async (currentPassword, newPassword) => {
    setLoading(true);
    try {
      const updatedUser = await changePassword(currentPassword, newPassword);
      setSnackbar({
        open: true,
        message: 'Password updated successfully! Welcome to your dashboard.',
        severity: 'success'
      });
      const role = updatedUser?.role || user?.role;
      const targetRoute = role === 'admin'
        ? '/admin'
        : role === 'technician'
        ? '/technician'
        : '/dashboard';
      navigate(targetRoute);
    } catch (err) {
      // Error passed via authError
    } finally {
      setLoading(false);
    }
  };

  const isForceChangeMode = Boolean(user && (user.mustChangePassword || user.must_change_password));

  return (
    <Box className="login-page">
      <Box className="login-shell">
        <Box component="section" className="login-brand-panel" aria-label="IT Help Desk">
          <Box className="login-brand-content">
            <Box className="login-brand-lockup">
              <Box className="login-brand-icon">
                <SupportAgentOutlinedIcon aria-hidden="true" />
              </Box>
              <Typography component="span" className="login-brand-name">
                IT Help Desk
              </Typography>
            </Box>

            <Box className="login-brand-message">
              <Typography component="h1" className="login-brand-title">
                Your IT support<br />
                <span>starts here.</span>
              </Typography>
              <Typography component="p" className="login-brand-description">
                Submit, track, and manage your IT support requests in one place.
              </Typography>
            </Box>

            <Box className="login-illustration" aria-hidden="true">
              <svg viewBox="0 0 360 220" role="presentation">
                <path d="M76 22h208a12 12 0 0 1 12 12v130H64V34a12 12 0 0 1 12-12Z" />
                <path d="M64 164h232l22 24H42l22-24Z" />
                <path d="M104 52h116a8 8 0 0 1 8 8v72H96V60a8 8 0 0 1 8-8Z" />
                <path d="M118 76h60M118 91h82M118 106h46" />
                <circle cx="193" cy="111" r="15" />
                <path d="m186 111 5 5 10-11" />
                <path d="M242 83h42a8 8 0 0 1 8 8v54h-58V91a8 8 0 0 1 8-8Z" />
                <path d="M250 100h26M250 112h18M250 124h22" />
              </svg>
            </Box>
          </Box>
        </Box>

        <Box component="section" className="login-form-panel" aria-label="Sign in">
          <Box className="login-mobile-brand">
            <Box className="login-brand-icon">
              <SupportAgentOutlinedIcon aria-hidden="true" />
            </Box>
            <Typography component="span" className="login-brand-name">
              IT Help Desk
            </Typography>
          </Box>
          <Box className="login-form-content">
            {isForceChangeMode ? (
              <ForceChangePasswordForm
                onPasswordChange={handlePasswordChangeSubmit}
                loading={loading}
                error={authError}
              />
            ) : (
              <LoginForm
                portal={portal}
                onLogin={handleLoginSubmit}
                loading={loading}
                error={authError}
              />
            )}
          </Box>
        </Box>
      </Box>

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

export default LoginPage;
