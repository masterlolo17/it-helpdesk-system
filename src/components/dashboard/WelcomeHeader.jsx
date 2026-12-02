import React from 'react';
import { Box, Typography } from '@mui/material';
import Button from '../common/Button';

const WelcomeHeader = ({ userFullName, onOpenSubmit }) => {
  return (
    <Box
      className="end-user-welcome"
      sx={{
        mb: 4,
        display: 'flex',
        flexDirection: { xs: 'column', md: 'row' },
        justifyContent: 'space-between',
        alignItems: { xs: 'flex-start', md: 'center' },
        gap: 2
      }}
    >
      <Box>
        <Typography component="h1" className="end-user-welcome-title" variant="h5" color="text.primary" sx={{ mb: 0.5, fontWeight: 700 }}>
          Welcome back, {userFullName || 'User'}
        </Typography>
        <Typography className="end-user-welcome-description" variant="body2" color="text.secondary">
          Submit a new issue or track the real-time status of your existing IT support tickets.
        </Typography>
      </Box>

      <Button
        className="end-user-primary-action"
        variant="contained"
        color="primary"
        size="large"
        onClick={onOpenSubmit}
        sx={{
          px: 3,
          py: 1.2,
          fontSize: '0.95rem',
          borderRadius: '10px',
          boxShadow: '0 4px 14px 0 rgba(79, 70, 229, 0.35)',
          '&:hover': {
            bgcolor: 'primary.dark',
          }
        }}
      >
        + Submit New Ticket
      </Button>
    </Box>
  );
};

export default WelcomeHeader;
