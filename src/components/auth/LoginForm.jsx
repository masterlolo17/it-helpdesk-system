import React, { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  Alert,
  Stack,
  Divider
} from '@mui/material';
import SupportAgentOutlinedIcon from '@mui/icons-material/SupportAgentOutlined';
import Input from '../common/Input';
import Button from '../common/Button';
import { useAuth } from '../../context/AuthContext';

const loginInputSx = {
  '& .MuiOutlinedInput-root': {
    height: 52,
    borderRadius: '8px',
    bgcolor: '#FFFFFF',
    transition: 'background-color 180ms ease, box-shadow 180ms ease',
    '& fieldset': { borderColor: '#DCE3DD' },
    '&:hover fieldset': { borderColor: '#AAB8AF' },
    '&.Mui-focused': {
      bgcolor: '#FFFFFF',
      boxShadow: '0 0 0 3px rgba(40, 96, 77, 0.12)'
    },
    '&.Mui-focused fieldset': { borderColor: '#28604D', borderWidth: '1px' },
    '& input': { fontSize: '14px', color: '#182620' },
    '& input::placeholder': { color: '#87928B', opacity: 1 },
    '& .MuiIconButton-root': {
      color: '#64716A',
      '&:focus-visible': { outline: '2px solid #28604D', outlineOffset: 2 }
    }
  }
};

const LoginForm = ({
  portal = 'user',
  onLogin,
  loading = false,
  error = ''
}) => {
  const [form, setForm] = useState({ username: '', password: '' });
  const [validationError, setValidationError] = useState('');
  const { clearError } = useAuth();

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setValidationError('');
    if (clearError) clearError();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setValidationError('');

    if (!form.username.trim() || !form.password) {
      setValidationError('Please enter both username and password');
      return;
    }

    onLogin(form.username.trim(), form.password, portal);
  };

  const displayError = validationError || error;

  return (
    <Paper
      elevation={0}
      sx={{
        width: '100%',
        maxWidth: 430,
        border: 0,
        borderRadius: 0,
        bgcolor: 'transparent',
        boxShadow: 'none'
      }}
    >
      <Box sx={{ textAlign: 'center', mb: 4 }}>
        <Box
          aria-hidden="true"
          sx={{
            display: 'grid',
            width: 64,
            height: 64,
            mx: 'auto',
            mb: 2.5,
            placeItems: 'center',
            borderRadius: '16px',
            bgcolor: '#E2F0E5',
            color: '#205740'
          }}
        >
          <SupportAgentOutlinedIcon sx={{ fontSize: 34 }} />
        </Box>
        <Typography
          component="h2"
          sx={{
            color: '#182620',
            fontFamily: 'Manrope, Inter, sans-serif',
            fontSize: { xs: '30px', sm: '34px' },
            fontWeight: 600,
            letterSpacing: '-0.04em',
            lineHeight: 1.2,
            mb: 1
          }}
        >
          Welcome back
        </Typography>
        <Typography sx={{ color: '#64716A', fontSize: '15px', lineHeight: 1.6 }}>
          Sign in to access your IT Help Desk.
        </Typography>
      </Box>

      {displayError && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: '8px', alignItems: 'center' }}>
          {displayError}
        </Alert>
      )}

      <form onSubmit={handleSubmit}>
        <Stack spacing={2.25}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
            <Typography
              component="label"
              htmlFor="username"
              sx={{ color: '#37463E', fontSize: '14px', fontWeight: 500 }}
            >
              Username
            </Typography>
            <Input
              id="username"
              name="username"
              value={form.username}
              onChange={handleChange}
              placeholder="Enter your username"
              required
              sx={loginInputSx}
            />
          </Box>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
            <Typography
              component="label"
              htmlFor="password"
              sx={{ color: '#37463E', fontSize: '14px', fontWeight: 500 }}
            >
              Password
            </Typography>
            <Input
              id="password"
              name="password"
              isPassword
              value={form.password}
              onChange={handleChange}
              placeholder="Enter your password"
              required
              sx={loginInputSx}
            />
          </Box>

          <Button
            type="submit"
            variant="contained"
            color="primary"
            size="large"
            fullWidth
            loading={loading}
            sx={{
              minHeight: 52,
              mt: 0.5,
              bgcolor: '#28604D',
              color: '#FFFFFF',
              fontSize: '15px',
              fontWeight: 600,
              borderRadius: '8px',
              boxShadow: 'none',
              transition: 'background-color 180ms ease, transform 180ms ease',
              '&:hover': { bgcolor: '#1F4D3D', boxShadow: 'none' },
              '&:active': { bgcolor: '#173D31', transform: 'translateY(1px)' },
              '&:focus-visible': { outline: '3px solid rgba(40, 96, 77, 0.28)', outlineOffset: 2 },
              '&.Mui-disabled': { bgcolor: '#A8B9B0', color: '#FFFFFF' }
            }}
          >
            Log in
          </Button>

          <Divider sx={{ borderColor: '#E5EAE6', my: 0.5 }} />

          <Box sx={{ textAlign: 'left' }}>
            <Typography sx={{ display: 'block', color: '#64716A', fontSize: '13px', lineHeight: 1.6 }}>
              Having trouble signing in? Contact your administrator.
            </Typography>
            <Typography sx={{ display: 'block', mt: 0.75, color: '#7A857E', fontSize: '12px', lineHeight: 1.5 }}>
              Accounts are managed by your administrator.
            </Typography>
          </Box>
        </Stack>
      </form>
    </Paper>
  );
};

export default LoginForm;
