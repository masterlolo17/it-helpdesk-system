import React, { useState } from 'react';
import {
  AppBar,
  Toolbar,
  Box,
  Typography,
  Avatar,
  Divider,
  Menu,
  MenuItem
} from '@mui/material';
import ConfirmationDialog from '../common/ConfirmationDialog';
import NotificationBell from './NotificationBell';
import SupportAgentOutlinedIcon from '@mui/icons-material/SupportAgentOutlined';

const Navbar = ({ user, onLogout, onOpenTicket, showBrandIcon = false }) => {
  const [anchorEl, setAnchorEl] = useState(null);
  const [showConfirmLogout, setShowConfirmLogout] = useState(false);

  const initials = user?.full_name
    ? user.full_name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase()
    : 'EU';
  const isTechnician = user?.role === 'technician';

  const handleMenuOpen = (e) => setAnchorEl(e.currentTarget);
  const handleMenuClose = () => setAnchorEl(null);

  const handleLogoutClick = () => {
    handleMenuClose();
    setShowConfirmLogout(true);
  };

  const handleConfirmLogout = () => {
    setShowConfirmLogout(false);
    onLogout();
  };

  return (
    <>
      <AppBar position="sticky" elevation={0} sx={{ bgcolor: '#FFFFFF', borderBottom: '1px solid #E2E8F0' }}>
        <Toolbar sx={{ justifyContent: 'space-between', px: { xs: 2, md: 6 } }}>
          
          {/* Left: System Branding */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            {showBrandIcon && <SupportAgentOutlinedIcon aria-hidden="true" sx={{ color: '#28604D', fontSize: 28 }} />}
            <Box>
              <Typography variant="h6" sx={{ color: 'text.primary', lineHeight: 1.1, fontSize: '1.125rem', fontWeight: 700 }}>
                IT Help Desk
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 500 }}>
                Employee Support Portal
              </Typography>
            </Box>
          </Box>

          {/* Right: User Profile & Controls */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            {(user?.role === 'end_user' || user?.role === 'technician') && (
              <NotificationBell onOpenTicket={onOpenTicket} technicianPresentation={isTechnician} />
            )}

            <Box
              onClick={handleMenuOpen}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                cursor: 'pointer',
                p: 0.5,
                px: 1,
                borderRadius: 2,
                transition: 'background-color 0.2s',
                '&:hover': { bgcolor: '#F1F5F9' }
              }}
            >
              <Avatar sx={{ bgcolor: 'primary.main', width: 36, height: 36, fontSize: '0.9rem', fontWeight: 700 }}>
                {initials}
              </Avatar>
              <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
                <Typography variant="subtitle2" sx={{ color: 'text.primary', lineHeight: 1.1 }}>
                  {user?.full_name || 'End User'}
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary', textTransform: 'capitalize' }}>
                  {user?.role ? user.role.replace('_', ' ') : 'End User'}
                </Typography>
              </Box>
            </Box>

            <Menu
              className={isTechnician ? 'technician-account-menu' : undefined}
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={handleMenuClose}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
              transformOrigin={{ vertical: 'top', horizontal: 'right' }}
              PaperProps={{
                sx: { minWidth: 200, mt: 1, borderRadius: '12px', border: '1px solid #E2E8F0' }
              }}
            >
              <Box sx={{ px: 2, py: 1.5 }}>
                <Typography variant="subtitle2">{user?.full_name}</Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                  {user?.email}
                </Typography>
                {user?.employee_id && (
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontSize: '0.72rem' }}>
                    ID: {user.employee_id}
                  </Typography>
                )}
              </Box>
              <Divider />
              <MenuItem onClick={handleLogoutClick} sx={{ py: 1, color: 'error.main', fontWeight: 600 }}>
                Logout
              </MenuItem>
            </Menu>
          </Box>
        </Toolbar>
      </AppBar>

      <ConfirmationDialog
        className={isTechnician ? 'technician-account-dialog' : undefined}
        open={showConfirmLogout}
        title="Confirm Logout"
        message="Are you sure you want to log out of your session?"
        confirmText="Log Out"
        confirmColor="error"
        onConfirm={handleConfirmLogout}
        onCancel={() => setShowConfirmLogout(false)}
      />
    </>
  );
};

export default Navbar;
