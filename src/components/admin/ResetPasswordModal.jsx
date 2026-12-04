import React, { useState, useEffect } from 'react';
import { Stack, Alert, Typography } from '@mui/material';
import Modal from '../common/Modal';
import Input from '../common/Input';
import Button from '../common/Button';
import { getPasswordError, PASSWORD_HELPER_TEXT } from '../../utils/passwordPolicy';

const ResetPasswordModal = ({
  open,
  onClose,
  onSubmit,
  user,
  submitting = false,
  serverError = ''
}) => {
  const [form, setForm] = useState({
    temporary_password: '',
    confirm_password: ''
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (open) {
      setForm({ temporary_password: '', confirm_password: '' });
      setErrors({});
    }
  }, [open, user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    const updated = { ...form, [name]: value };
    setForm(updated);
    setErrors((prev) => ({
      ...prev,
      temporary_password: updated.temporary_password ? getPasswordError(updated.temporary_password) : '',
      confirm_password: updated.confirm_password
        ? (updated.temporary_password === updated.confirm_password ? '' : 'Passwords do not match.')
        : ''
    }));
  };

  const validate = () => {
    const newErrors = {};
    if (!form.temporary_password) {
      newErrors.temporary_password = 'New temporary password is required.';
    } else {
      const passwordError = getPasswordError(form.temporary_password);
      if (passwordError) newErrors.temporary_password = passwordError;
    }

    if (!form.confirm_password) {
      newErrors.confirm_password = 'Confirmation password is required.';
    } else if (form.temporary_password !== form.confirm_password) {
      newErrors.confirm_password = 'Passwords do not match.';
    }

    return newErrors;
  };

  const handleSubmit = () => {
    const newErrors = validate();
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    onSubmit(user.id, form.temporary_password);
  };

  const actions = (
    <>
      <Button variant="outlined" color="inherit" onClick={onClose} disabled={submitting}>
        Cancel
      </Button>
      <Button variant="contained" color="primary" onClick={handleSubmit} loading={submitting} disabled={Boolean(getPasswordError(form.temporary_password)) || !form.temporary_password || form.temporary_password !== form.confirm_password}>
        Reset Password
      </Button>
    </>
  );

  return (
    <Modal
      className="admin-dialog"
      open={open}
      onClose={onClose}
      title={`Reset Password: ${user?.username || ''}`}
      subtitle="Issue a new temporary password for this user account."
      actions={actions}
      maxWidth="xs"
    >
      <Stack spacing={2.5}>
        {serverError && (
          <Alert severity="error" sx={{ borderRadius: '8px' }}>
            {serverError}
          </Alert>
        )}

        <Input
          id="reset-temp-password"
          name="temporary_password"
          label="New Temporary Password"
          isPassword
          required
          placeholder="Enter a strong temporary password"
          value={form.temporary_password}
          onChange={handleChange}
          error={Boolean(errors.temporary_password)}
          helperText={errors.temporary_password || PASSWORD_HELPER_TEXT}
        />

        <Input
          id="reset-confirm-password"
          name="confirm_password"
          label="Confirm Temporary Password"
          isPassword
          required
          placeholder="Re-enter temporary password"
          value={form.confirm_password}
          onChange={handleChange}
          error={Boolean(errors.confirm_password)}
          helperText={errors.confirm_password}
        />

        <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic', fontSize: '0.82rem' }}>
          Hint: The user must choose a new password at next login.
        </Typography>
      </Stack>
    </Modal>
  );
};

export default ResetPasswordModal;
