import React, { useState, useRef } from 'react';
import { Box, Typography, Stack, MenuItem, Button as MuiButton } from '@mui/material';
import Modal from '../common/Modal';
import Input from '../common/Input';
import Button from '../common/Button';
import { TICKET_CATEGORIES } from '../../constants/ticketOptions';
import { formatFileSize } from '../../utils/formatFileSize';
import './SubmitTicketModal.css';

const ALLOWED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.pdf', '.txt', '.log'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const MAX_FILES = 3;

const SubmitTicketModal = ({ open, onClose, onSubmit, submitting = false }) => {
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState([]);
  const [errors, setErrors] = useState({});
  const [attachmentError, setAttachmentError] = useState('');

  const fileInputRef = useRef(null);

  const resetForm = () => {
    setSubject('');
    setCategory('');
    setDescription('');
    setFiles([]);
    setErrors({});
    setAttachmentError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleClose = () => {
    if (!submitting) {
      resetForm();
      onClose();
    }
  };

  const handleFileChange = (e) => {
    setAttachmentError('');
    const selected = Array.from(e.target.files || []);
    if (selected.length === 0) return;

    // Reset input value so same file can be selected again if removed
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    if (files.length + selected.length > MAX_FILES) {
      setAttachmentError(`Too many files. You can attach a maximum of ${MAX_FILES} files.`);
      return;
    }

    const validNewFiles = [];
    const violationMessages = [];

    for (const file of selected) {
      const ext = '.' + file.name.split('.').pop().toLowerCase();
      if (!ALLOWED_EXTENSIONS.includes(ext)) {
        violationMessages.push(`"${file.name}": File type not allowed. Allowed: png, jpg, jpeg, pdf, txt, log.`);
        continue;
      }
      if (file.size > MAX_FILE_SIZE) {
        violationMessages.push(`"${file.name}": File is too large (max 5 MB).`);
        continue;
      }
      validNewFiles.push(file);
    }

    if (violationMessages.length > 0) {
      setAttachmentError(violationMessages.join(' '));
      return;
    }

    setFiles((prev) => [...prev, ...validNewFiles]);
  };

  const handleRemoveFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setAttachmentError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const newErrors = {};

    if (!subject.trim()) newErrors.subject = 'Subject is required';
    if (!category) newErrors.category = 'Please select a category';
    if (!description.trim()) newErrors.description = 'Please describe your problem';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    if (files.length > MAX_FILES) {
      setAttachmentError(`Maximum ${MAX_FILES} files allowed.`);
      return;
    }

    onSubmit({
      subject: subject.trim(),
      category,
      description: description.trim(),
      files
    });

    // Reset after dispatching submit
    resetForm();
  };

  const modalActions = (
    <>
      <Button className="ticket-modal-cancel" variant="outlined" color="inherit" onClick={handleClose} disabled={submitting}>
        Cancel
      </Button>
      <Button className="ticket-modal-submit" variant="contained" color="primary" onClick={handleSubmit} loading={submitting} disabled={submitting}>
        Submit Ticket
      </Button>
    </>
  );

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Submit a Support Ticket"
      subtitle="Describe your IT issue and our support team will help you shortly."
      actions={modalActions}
      maxWidth="sm"
      className="submit-ticket-modal"
    >
      <form className="submit-ticket-form" onSubmit={handleSubmit}>
        <Stack spacing={2.5}>
          <Box className="ticket-form-field">
            <Typography component="label" htmlFor="ticket-subject" className="ticket-form-label">
              Subject / Issue Summary <span aria-hidden="true">*</span>
            </Typography>
            <Input
              id="ticket-subject"
              required
              placeholder="Enter a brief summary of your issue"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              error={Boolean(errors.subject)}
              helperText={errors.subject}
              disabled={submitting}
            />
          </Box>

          <Box className="ticket-form-field">
            <Typography component="label" htmlFor="ticket-category" className="ticket-form-label">
              Category <span aria-hidden="true">*</span>
            </Typography>
            <Input
              id="ticket-category"
              select
              required
              SelectProps={{
                displayEmpty: true,
                renderValue: (selected) => selected || <span className="ticket-select-placeholder">Select a category</span>,
                MenuProps: { PaperProps: { className: 'ticket-category-menu' } }
              }}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              error={Boolean(errors.category)}
              helperText={errors.category || 'Select the area that best describes your problem'}
              disabled={submitting}
            >
              {TICKET_CATEGORIES.map((cat) => (
                <MenuItem key={cat} value={cat}>
                  {cat}
                </MenuItem>
              ))}
            </Input>
          </Box>

          <Box className="ticket-form-field ticket-description-field">
            <Typography component="label" htmlFor="ticket-description" className="ticket-form-label">
              Detailed Description <span aria-hidden="true">*</span>
            </Typography>
            <Input
              id="ticket-description"
              required
              multiline
              minRows={5}
              maxRows={11}
              placeholder="Describe the issue, including any error messages or when the problem started."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              error={Boolean(errors.description)}
              helperText={errors.description}
              disabled={submitting}
            />
          </Box>

          {/* Attachment upload */}
          <Box>
            <Typography variant="subtitle2" className="ticket-attachments-title">
              Attachments (optional)
            </Typography>
            <Typography variant="caption" className="ticket-attachments-hint">
              Up to 3 files (max 5 MB per file). Allowed: png, jpg, jpeg, pdf, txt, log.
            </Typography>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".png,.jpg,.jpeg,.pdf,.txt,.log"
              style={{ display: 'none' }}
              onChange={handleFileChange}
              disabled={submitting || files.length >= MAX_FILES}
            />

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
              <MuiButton
                variant="outlined"
                size="small"
                onClick={() => fileInputRef.current?.click()}
                disabled={submitting || files.length >= MAX_FILES}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                Attach files
              </MuiButton>
              {files.length > 0 && (
                <Typography variant="caption" color="text.secondary">
                  {files.length} of {MAX_FILES} attached
                </Typography>
              )}
            </Box>

            {/* Inline violation error */}
            {attachmentError && (
              <Typography variant="caption" color="error" sx={{ display: 'block', mt: 1, fontWeight: 500 }}>
                {attachmentError}
              </Typography>
            )}

            {/* Selected files list */}
            {files.length > 0 && (
              <Stack spacing={1} sx={{ mt: 1.5 }}>
                {files.map((file, idx) => (
                  <Box
                    key={idx}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      p: 1,
                      px: 1.5,
                      bgcolor: '#F5F4EF',
                      border: '1px solid #DCE3DD',
                      borderRadius: '7px'
                    }}
                  >
                    <Box sx={{ overflow: 'hidden', mr: 1 }}>
                      <Typography variant="body2" className="ticket-file-name" sx={{ fontWeight: 500 }}>
                        {file.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {formatFileSize(file.size)}
                      </Typography>
                    </Box>
                    <MuiButton
                      size="small"
                      color="error"
                      onClick={() => handleRemoveFile(idx)}
                      disabled={submitting}
                      sx={{ textTransform: 'none', fontWeight: 600, minWidth: 'auto', px: 1 }}
                    >
                      Remove
                    </MuiButton>
                  </Box>
                ))}
              </Stack>
            )}
          </Box>
        </Stack>
      </form>
    </Modal>
  );
};

export default SubmitTicketModal;
