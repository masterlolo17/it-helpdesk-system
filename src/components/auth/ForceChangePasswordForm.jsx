import React, { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  Alert,
  Stack,
  Chip
} from '@mui/material';
import Input from '../common/Input';
import Button from '../common/Button';
import { getPasswordError, PASSWORD_HELPER_TEXT } from '../../utils/passwordPolicy';

const ForceChangePasswordForm = ({ onPasswordChange, loading = false, error = '' }) => {
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [fieldErrors, setFieldErrors] = useState({});

  const validateField = (name, value, updatedForm) => {
    const errors = { ...fieldErrors };

    if (name === 'newPassword') {
      const passwordError = value ? getPasswordError(value) : '';
      if (passwordError) {
        errors.newPassword = passwordError;
      } else {
        delete errors.newPassword;
      }

      if (updatedForm.confirmPassword && value !== updatedForm.confirmPassword) {
        errors.confirmPassword = 'Passwords do not match';
      } else if (updatedForm.confirmPassword) {
        delete errors.confirmPassword;
      }
    }

    if (name === 'confirmPassword') {
      if (value && value !== updatedForm.newPassword) {
        errors.confirmPassword = 'Passwords do not match';
      } else {
        delete errors.confirmPassword;
      }
    }

    if (name === 'currentPassword') {
      if (!value.trim()) {
        errors.currentPassword = 'Current temporary password is required';
      } else {
        delete errors.currentPassword;
      }
    }

    setFieldErrors(errors);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const updatedForm = { ...form, [name]: value };
    setForm(updatedForm);
    validateField(name, value, updatedForm);
  };

  const isValid =
    form.currentPassword.trim() !== '' &&
    !getPasswordError(form.newPassword) &&
    form.newPassword !== '' &&
    form.newPassword === form.confirmPassword &&
    Object.keys(fieldErrors).length === 0;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isValid) return;
    onPasswordChange(form.currentPassword, form.newPassword);
  };

  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 3, sm: 4 },
        width: '100%',
        maxWidth: 460,
        borderRadius: '16px',
        border: '1px solid #E2E8F0',
        bgcolor: '#FFFFFF',
        boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.08), 0 8px 10px -6px rgba(15, 23, 42, 0.04)'
      }}
    >
      <Box sx={{ textAlign: 'center', mb: 3 }}>
        <Chip
          label="Security Action Required"
          color="warning"
          size="small"
          sx={{ mb: 2, fontWeight: 600 }}
        />
        <Typography variant="h5" sx={{ color: 'text.primary', fontWeight: 700, mb: 1 }}>
          Set New Password
        </Typography>
        <Typography variant="body2" color="text.secondary">
          First-time login detected. You must update your temporary password before proceeding to the IT Help Desk Dashboard.
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: '8px' }}>
          {error}
        </Alert>
      )}

      <form onSubmit={handleSubmit}>
        <Stack spacing={2.5}>
          <Input
            id="currentPassword"
            name="currentPassword"
            label="Current (Temporary) Password"
            isPassword
            value={form.currentPassword}
            onChange={handleChange}
            error={Boolean(fieldErrors.currentPassword)}
            helperText={fieldErrors.currentPassword}
            required
          />

          <Input
            id="newPassword"
            name="newPassword"
            label="New Password"
            isPassword
            value={form.newPassword}
            onChange={handleChange}
            error={Boolean(fieldErrors.newPassword)}
            helperText={fieldErrors.newPassword || PASSWORD_HELPER_TEXT}
            required
          />

          <Input
            id="confirmPassword"
            name="confirmPassword"
            label="Confirm New Password"
            isPassword
            value={form.confirmPassword}
            onChange={handleChange}
            error={Boolean(fieldErrors.confirmPassword)}
            helperText={fieldErrors.confirmPassword}
            required
          />

          <Button
            type="submit"
            variant="contained"
            color="primary"
            size="large"
            fullWidth
            disabled={!isValid}
            loading={loading}
            sx={{ py: 1.4, fontSize: '0.95rem', mt: 1 }}
          >
            Update Password & Access Dashboard
          </Button>

          <Typography variant="caption" color="text.secondary" align="center" sx={{ display: 'block', mt: 1 }}>
            Note: This security step cannot be skipped or bypassed.
          </Typography>
        </Stack>
      </form>
    </Paper>
  );
};

export default ForceChangePasswordForm;
