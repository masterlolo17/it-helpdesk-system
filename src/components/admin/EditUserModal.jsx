import React, { useState, useEffect } from 'react';
import { Stack, MenuItem, Alert } from '@mui/material';
import Modal from '../common/Modal';
import Input from '../common/Input';
import Button from '../common/Button';

const ROLE_OPTIONS = [
  { value: 'end_user', label: 'End User' },
  { value: 'technician', label: 'Technician' },
  { value: 'admin', label: 'Admin' }
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const EditUserModal = ({
  open,
  onClose,
  onSubmit,
  user,
  isCurrentAdmin = false,
  submitting = false,
  serverError = ''
}) => {
  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    employee_id: user?.employee_id || '',
    email: user?.email || '',
    role: user?.role || 'end_user'
  });
  const [errors, setErrors] = useState({});
  const [lastServerError, setLastServerError] = useState('');

  useEffect(() => {
    if (user) {
      setForm({
        full_name: user.full_name || '',
        employee_id: user.employee_id || '',
        email: user.email || '',
        role: user.role || 'end_user'
      });
      setErrors({});
      setLastServerError('');
    }
  }, [user]);

  useEffect(() => {
    if (serverError && serverError !== lastServerError) {
      setLastServerError(serverError);
      const lower = serverError.toLowerCase();
      if (lower.includes('email')) {
        setErrors((prev) => ({ ...prev, email: serverError }));
      } else if (lower.includes('employee id') || lower.includes('employee_id')) {
        setErrors((prev) => ({ ...prev, employee_id: serverError }));
      }
    }
  }, [serverError, lastServerError]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const newErrors = {};
    if (!form.full_name.trim()) newErrors.full_name = 'Full name is required';
    if (!form.employee_id.trim()) newErrors.employee_id = 'Employee ID is required';

    const trimmedEmail = form.email.trim();
    const originalEmail = (user?.email || '').trim();

    if (!originalEmail && !trimmedEmail) {
      // Allowed: left empty and unchanged for an account that had no email
    } else if (!trimmedEmail) {
      newErrors.email = 'Email is required';
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      newErrors.email = 'Please enter a valid email address.';
    }

    return newErrors;
  };

  const handleSubmit = () => {
    const newErrors = validate();
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const payload = {
      full_name: form.full_name,
      employee_id: form.employee_id,
      role: form.role
    };

    const trimmedEmail = form.email.trim();
    const originalEmail = (user?.email || '').trim();

    // Only send email if not left empty and unchanged
    if (originalEmail || trimmedEmail) {
      payload.email = trimmedEmail;
    }

    onSubmit(user.id, payload);
  };

  const actions = (
    <>
      <Button variant="outlined" color="inherit" onClick={onClose} disabled={submitting}>
        Cancel
      </Button>
      <Button variant="contained" color="primary" onClick={handleSubmit} loading={submitting}>
        Save Changes
      </Button>
    </>
  );

  return (
    <Modal
      className="admin-dialog"
      open={open}
      onClose={onClose}
      title={`Edit User: ${user?.username || ''}`}
      subtitle="Update the user's profile information and role assignment."
      actions={actions}
      maxWidth="sm"
    >
      <Stack spacing={2.5}>
        {serverError &&
          !serverError.toLowerCase().includes('email') &&
          !serverError.toLowerCase().includes('employee') && (
            <Alert severity="error" sx={{ borderRadius: '8px' }}>
              {serverError}
            </Alert>
          )}

        <Input
          id="edit-user-username"
          name="username"
          label="Username"
          value={user?.username || ''}
          disabled
          helperText="Username cannot be changed."
        />

        <Input
          id="edit-user-full-name"
          name="full_name"
          label="Full Name"
          required
          value={form.full_name}
          onChange={handleChange}
          error={Boolean(errors.full_name)}
          helperText={errors.full_name}
        />

        <Input
          id="edit-user-employee-id"
          name="employee_id"
          label="Employee ID"
          required
          value={form.employee_id}
          onChange={handleChange}
          error={Boolean(errors.employee_id)}
          helperText={errors.employee_id}
        />

        <Input
          id="edit-user-email"
          name="email"
          type="email"
          label="Email"
          required={Boolean(user?.email)}
          placeholder="e.g., msantos@example.com"
          value={form.email}
          onChange={handleChange}
          error={Boolean(errors.email)}
          helperText={
            errors.email ||
            (user?.email
              ? 'Used for email notifications.'
              : 'Enter an email to save this field, or leave empty to keep unchanged.')
          }
        />

        <Input
          id="edit-user-role"
          name="role"
          select
          label="Role"
          required
          value={form.role}
          onChange={handleChange}
          disabled={isCurrentAdmin}
          helperText={isCurrentAdmin ? 'You cannot change your own role.' : ''}
        >
          {ROLE_OPTIONS.map((opt) => (
            <MenuItem key={opt.value} value={opt.value}>
              {opt.label}
            </MenuItem>
          ))}
        </Input>
      </Stack>
    </Modal>
  );
};

export default EditUserModal;
