import React, { useState, useEffect } from 'react';
import { Stack, MenuItem, Typography, Alert } from '@mui/material';
import Modal from '../common/Modal';
import Input from '../common/Input';
import Button from '../common/Button';
import { getPasswordError, PASSWORD_HELPER_TEXT } from '../../utils/passwordPolicy';

const ROLE_OPTIONS = [
  { value: 'end_user', label: 'End User' },
  { value: 'technician', label: 'Technician' },
  { value: 'admin', label: 'Admin' }
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const CreateUserModal = ({ open, onClose, onSubmit, submitting = false, serverError = '' }) => {
  const [form, setForm] = useState({
    full_name: '',
    employee_id: '',
    email: '',
    username: '',
    temp_password: '',
    role: 'end_user'
  });
  const [errors, setErrors] = useState({});
  const [lastServerError, setLastServerError] = useState('');

  useEffect(() => {
    if (serverError && serverError !== lastServerError) {
      setLastServerError(serverError);
      const lower = serverError.toLowerCase();
      if (lower.includes('email')) {
        setErrors((prev) => ({ ...prev, email: serverError }));
      } else if (lower.includes('username')) {
        setErrors((prev) => ({ ...prev, username: serverError }));
      } else if (lower.includes('employee id') || lower.includes('employee_id')) {
        setErrors((prev) => ({ ...prev, employee_id: serverError }));
      }
    }
  }, [serverError, lastServerError]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (name === 'temp_password') {
      setErrors((prev) => ({ ...prev, temp_password: value ? getPasswordError(value) : 'Temporary password is required.' }));
      return;
    }
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!form.full_name.trim()) newErrors.full_name = 'Full name is required';
    if (!form.employee_id.trim()) newErrors.employee_id = 'Employee ID is required';
    if (!form.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!EMAIL_PATTERN.test(form.email.trim())) {
      newErrors.email = 'Please enter a valid email address.';
    }
    if (!form.username.trim()) newErrors.username = 'Username is required';
    if (!form.temp_password) newErrors.temp_password = 'Temporary password is required.';
    else {
      const passwordError = getPasswordError(form.temp_password);
      if (passwordError) newErrors.temp_password = passwordError;
    }
    if (!form.role) newErrors.role = 'Role is required';
    return newErrors;
  };

  const handleSubmit = () => {
    const newErrors = validate();
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    onSubmit(form);
  };

  const handleClose = () => {
    setForm({ full_name: '', employee_id: '', email: '', username: '', temp_password: '', role: 'end_user' });
    setErrors({});
    setLastServerError('');
    onClose();
  };

  const actions = (
    <>
      <Button variant="outlined" color="inherit" onClick={handleClose} disabled={submitting}>
        Cancel
      </Button>
      <Button variant="contained" color="primary" onClick={handleSubmit} loading={submitting} disabled={Boolean(getPasswordError(form.temp_password)) || !form.temp_password}>
        Create Account
      </Button>
    </>
  );

  return (
    <Modal
      className="admin-dialog"
      open={open}
      onClose={handleClose}
      title="Create New User Account"
      subtitle="The new account will require a password change on first login."
      actions={actions}
      maxWidth="sm"
    >
      <Stack spacing={2.5}>
        {serverError &&
          !serverError.toLowerCase().includes('email') &&
          !serverError.toLowerCase().includes('username') &&
          !serverError.toLowerCase().includes('employee') && (
            <Alert severity="error" sx={{ borderRadius: '8px' }}>
              {serverError}
            </Alert>
          )}

        <Input
          id="new-user-full-name"
          name="full_name"
          label="Full Name"
          required
          placeholder="e.g., Maria Santos"
          value={form.full_name}
          onChange={handleChange}
          error={Boolean(errors.full_name)}
          helperText={errors.full_name}
        />

        <Input
          id="new-user-employee-id"
          name="employee_id"
          label="Employee ID"
          required
          placeholder="e.g., EMP-1010 or TECH-205"
          value={form.employee_id}
          onChange={handleChange}
          error={Boolean(errors.employee_id)}
          helperText={errors.employee_id}
        />

        <Input
          id="new-user-email"
          name="email"
          type="email"
          label="Email"
          required
          placeholder="e.g., msantos@example.com"
          value={form.email}
          onChange={handleChange}
          error={Boolean(errors.email)}
          helperText={errors.email || 'Used for email notifications.'}
        />

        <Input
          id="new-user-username"
          name="username"
          label="Username"
          required
          placeholder="e.g., msantos"
          value={form.username}
          onChange={handleChange}
          error={Boolean(errors.username)}
          helperText={errors.username || 'Must be unique across all accounts'}
        />

        <Input
          id="new-user-temp-password"
          name="temp_password"
          label="Temporary Password"
          isPassword
          required
          placeholder="Enter a strong temporary password"
          value={form.temp_password}
          onChange={handleChange}
          error={Boolean(errors.temp_password)}
          helperText={errors.temp_password || `${PASSWORD_HELPER_TEXT} User must change this on first login.`}
        />

        <Input
          id="new-user-role"
          name="role"
          select
          label="Role"
          required
          value={form.role}
          onChange={handleChange}
          error={Boolean(errors.role)}
          helperText={errors.role || 'User Role'}
        >
          {ROLE_OPTIONS.map((opt) => (
            <MenuItem key={opt.value} value={opt.value}>
              {opt.label}
            </MenuItem>
          ))}
        </Input>

        <Typography variant="caption" color="text.secondary">
          Note: Self-registration is disabled. All accounts must be created by an Administrator.
        </Typography>
      </Stack>
    </Modal>
  );
};

export default CreateUserModal;
