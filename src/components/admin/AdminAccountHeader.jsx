import React, { useState } from 'react';
import { AppBar, Avatar, Box, ButtonBase, Divider, Menu, MenuItem, Toolbar, Typography } from '@mui/material';
import ConfirmationDialog from '../common/ConfirmationDialog';

const AdminAccountHeader = ({ user, onLogout }) => {
  const [anchorEl, setAnchorEl] = useState(null);
  const [showConfirmLogout, setShowConfirmLogout] = useState(false);
  const initials = user?.full_name
    ? user.full_name.split(' ').map((part) => part[0]).join('').substring(0, 2).toUpperCase()
    : 'AD';

  const handleLogout = () => {
    setShowConfirmLogout(false);
    onLogout();
  };

  return (
    <>
      <AppBar className="admin-account-header" position="sticky" elevation={0}>
        <Toolbar className="admin-account-toolbar">
          <ButtonBase
            className="admin-account-profile"
            aria-label="Open administrator account menu"
            aria-haspopup="menu"
            aria-expanded={Boolean(anchorEl)}
            onClick={(event) => setAnchorEl(event.currentTarget)}
          >
            <Avatar className="admin-account-avatar">{initials}</Avatar>
            <Box className="admin-account-copy">
              <Typography className="admin-account-name">{user?.full_name || 'System Administrator'}</Typography>
              <Typography className="admin-account-role">Admin</Typography>
            </Box>
          </ButtonBase>
          <Menu
            className="admin-account-menu"
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={() => setAnchorEl(null)}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            PaperProps={{ sx: { minWidth: 220, mt: 1, borderRadius: '8px', border: '1px solid #DCE3DD' } }}
          >
            <Box sx={{ px: 2, py: 1.5 }}>
              <Typography variant="subtitle2">{user?.full_name || 'System Administrator'}</Typography>
              {user?.email && <Typography variant="caption" color="text.secondary">{user.email}</Typography>}
              {user?.employee_id && (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                  ID: {user.employee_id}
                </Typography>
              )}
            </Box>
            <Divider />
            <MenuItem
              onClick={() => { setAnchorEl(null); setShowConfirmLogout(true); }}
              sx={{ py: 1, color: 'error.main', fontWeight: 600 }}
            >
              Log out
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>
      <ConfirmationDialog
        className="admin-dialog"
        open={showConfirmLogout}
        title="Confirm Logout"
        message="Are you sure you want to log out of your session?"
        confirmText="Log Out"
        confirmColor="error"
        onConfirm={handleLogout}
        onCancel={() => setShowConfirmLogout(false)}
      />
    </>
  );
};

export default AdminAccountHeader;
