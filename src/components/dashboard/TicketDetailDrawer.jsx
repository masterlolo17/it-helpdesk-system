import React, { useState, useEffect } from 'react';
import {
  Drawer,
  Box,
  Typography,
  Divider,
  Paper,
  Stack,
  Avatar,
  Button as MuiButton,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material';
import StatusBadge from '../common/StatusBadge';
import Button from '../common/Button';
import Input from '../common/Input';
import { commentService } from '../../services/commentService';
import { attachmentService } from '../../services/attachmentService';
import { ticketService } from '../../services/ticketService';
import { formatDateTime } from '../../utils/formatDate';
import { formatFileSize } from '../../utils/formatFileSize';
import { formatDuration } from '../../utils/formatDuration';
import ImagePreviewDialog from '../common/ImagePreviewDialog';

const TicketDetailDrawer = ({ ticket, onClose, onShowToast, onRefreshTicket }) => {
  const [comments, setComments] = useState([]);
  const [loadingComments, setLoadingComments] = useState(false);

  const [attachments, setAttachments] = useState([]);
  const [loadingAttachments, setLoadingAttachments] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [previewAttachment, setPreviewAttachment] = useState(null);

  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  const [reopenDialogOpen, setReopenDialogOpen] = useState(false);
  const [reopenReason, setReopenReason] = useState('');
  const [reopenError, setReopenError] = useState('');
  const [reopeningTicket, setReopeningTicket] = useState(false);

  // Fetch comments and attachments whenever a ticket is selected
  useEffect(() => {
    if (!ticket) {
      setComments([]);
      setAttachments([]);
      setReplyText('');
      return;
    }

    let cancelled = false;

    const fetchComments = async () => {
      setLoadingComments(true);
      try {
        const data = await commentService.getComments(ticket.id);
        if (!cancelled) setComments(data);
      } catch (err) {
        if (!cancelled && onShowToast) {
          onShowToast('Failed to load comments: ' + err.message, 'error');
        }
      } finally {
        if (!cancelled) setLoadingComments(false);
      }
    };

    const fetchAttachments = async () => {
      setLoadingAttachments(true);
      try {
        const data = await attachmentService.getAttachments(ticket.id);
        if (!cancelled) setAttachments(data);
      } catch (err) {
        if (!cancelled && onShowToast) {
          onShowToast('Failed to load attachments: ' + err.message, 'error');
        }
      } finally {
        if (!cancelled) setLoadingAttachments(false);
      }
    };

    fetchComments();
    fetchAttachments();

    return () => {
      cancelled = true;
    };
  }, [ticket?.id]);

  if (!ticket) return null;

  const isResolved = ticket.status === 'Resolved';
  const isClosed = ticket.status === 'Closed';
  const isResolvedOrClosed = isResolved || isClosed;

  const normalAttachments = attachments.filter((att) => !att.is_proof);
  const proofAttachments = attachments.filter((att) => att.is_proof);

  const handleDownload = async (att) => {
    setDownloadingId(att.id);
    try {
      await attachmentService.downloadAttachment(att.id, att.original_name);
    } catch (err) {
      if (onShowToast) {
        onShowToast('Download failed: ' + err.message, 'error');
      }
    } finally {
      setDownloadingId(null);
    }
  };

  const handleUploadFiles = async (e) => {
    if (isResolvedOrClosed) return;
    const selectedFiles = Array.from(e.target.files || []);
    if (!selectedFiles.length) return;
    if (normalAttachments.length + selectedFiles.length > 5) {
      if (onShowToast) {
        onShowToast('A ticket can have at most 5 attachments.', 'error');
      }
      e.target.value = '';
      return;
    }
    setUploadingFiles(true);
    try {
      await attachmentService.uploadAttachments(ticket.id, selectedFiles);
      const updated = await attachmentService.getAttachments(ticket.id);
      setAttachments(updated);
      if (onShowToast) {
        onShowToast('Files added successfully.', 'success');
      }
    } catch (err) {
      if (onShowToast) {
        onShowToast(err.message, 'error');
      }
      if (onRefreshTicket) onRefreshTicket();
    } finally {
      setUploadingFiles(false);
      e.target.value = '';
    }
  };

  const handleSendReply = async () => {
    if (isClosed) return;
    const trimmed = replyText.trim();
    if (!trimmed) return;

    setSendingReply(true);
    try {
      await commentService.postComment(ticket.id, trimmed, false);
      setReplyText('');
      // Refetch from backend so the new message is canonical
      const updated = await commentService.getComments(ticket.id);
      setComments(updated);
    } catch (err) {
      if (onShowToast) onShowToast(err.message, 'error');
      if (onRefreshTicket) onRefreshTicket();
    } finally {
      setSendingReply(false);
    }
  };

  // End-User drawer only shows public comments (backend already filters,
  // but guard here too in case ticket is opened by staff with same component)
  const visibleComments = comments.filter((c) => !c.is_internal);

  const handleOpenReopenDialog = () => {
    setReopenReason('');
    setReopenError('');
    setReopenDialogOpen(true);
  };

  const handleCloseReopenDialog = () => {
    if (reopeningTicket) return;
    setReopenDialogOpen(false);
    setReopenReason('');
    setReopenError('');
  };

  const handleSubmitReopen = async () => {
    const trimmed = reopenReason.trim();
    if (trimmed.length < 3) {
      setReopenError('Please describe what is still not working (at least 3 characters).');
      return;
    }
    if (trimmed.length > 500) {
      setReopenError('Description must be 500 characters or fewer.');
      return;
    }
    setReopeningTicket(true);
    setReopenError('');
    try {
      const res = await ticketService.reopenTicket(ticket.id, trimmed);
      setReopenDialogOpen(false);
      setReopenReason('');
      if (onShowToast) onShowToast(res.message || 'Ticket reopened.', 'success');
      if (onRefreshTicket) onRefreshTicket();
    } catch (err) {
      setReopenError(err.message || 'Failed to reopen ticket.');
    } finally {
      setReopeningTicket(false);
    }
  };

  const autoCloseDuration =
    ticket.auto_close_minutes_left !== null && ticket.auto_close_minutes_left !== undefined
      ? Number(ticket.auto_close_minutes_left) > 0
        ? formatDuration(Number(ticket.auto_close_minutes_left) * 60)
        : 'a few moments'
      : '3 days';

  return (
    <Drawer
      anchor="right"
      open={Boolean(ticket)}
      onClose={onClose}
      PaperProps={{
        sx: {
          width: { xs: '100%', sm: 540 },
          maxWidth: '100vw',
          display: 'flex',
          flexDirection: 'column',
          height: '100%'
        }
      }}
    >
      {/* ── 1) HEADER ── */}
      <Box
        sx={{
          px: { xs: 2, sm: 3 },
          py: 2,
          borderBottom: '1px solid',
          borderColor: 'divider',
          flexShrink: 0,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 2,
          flexWrap: 'wrap'
        }}
      >
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
            <Typography variant="subtitle2" sx={{ color: 'primary.main', fontWeight: 700 }}>
              {ticket.ticket_code || ticket.id}
            </Typography>
            <StatusBadge status={ticket.status} />
          </Box>
          <Typography variant="caption" color="text.secondary">
            Category: {ticket.category} • Submitted: {formatDateTime(ticket.created_at || ticket.dateSubmitted)}
          </Typography>
        </Box>

        <MuiButton
          onClick={onClose}
          size="small"
          sx={{ color: 'text.secondary', fontWeight: 600, minWidth: 'auto', px: 1, textTransform: 'none' }}
        >
          Close
        </MuiButton>
      </Box>

      {/* ── 2) BODY ── */}
      <Box
        sx={{
          flex: 1,
          overflowY: 'auto',
          overflowX: 'hidden',
          px: { xs: 2, sm: 3 },
          py: 2
        }}
      >
        {/* Closed ticket notice */}
        {isClosed && (
          <Alert
            severity="info"
            icon={false}
            sx={{
              mb: 2.5,
              borderRadius: '8px',
              fontSize: '0.85rem',
              fontWeight: 500,
              bgcolor: '#EFF6FF',
              color: '#1E40AF',
              border: '1px solid #BFDBFE',
              '& .MuiAlert-message': { p: 0 }
            }}
          >
            This ticket is closed. If the problem comes back, please submit a new ticket.
          </Alert>
        )}

        {/* Resolved ticket notice with Reopen button */}
        {isResolved && (
          <Alert
            severity="info"
            icon={false}
            sx={{
              mb: 2.5,
              borderRadius: '8px',
              fontSize: '0.85rem',
              fontWeight: 500,
              bgcolor: '#EFF6FF',
              color: '#1E40AF',
              border: '1px solid #BFDBFE',
              '& .MuiAlert-message': { p: 0, width: '100%' }
            }}
          >
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <Typography variant="body2" sx={{ fontSize: '0.85rem' }}>
                This ticket was marked as resolved. It will close automatically in {autoCloseDuration} unless you tell us it is not fixed.
              </Typography>
              <Box>
                <MuiButton
                  size="small"
                  variant="outlined"
                  onClick={handleOpenReopenDialog}
                  sx={{
                    textTransform: 'none',
                    fontWeight: 600,
                    bgcolor: '#FFFFFF',
                    borderColor: '#93C5FD',
                    color: '#1E40AF',
                    '&:hover': {
                      bgcolor: '#F0F9FF',
                      borderColor: '#60A5FA'
                    }
                  }}
                >
                  Problem not fixed? Reopen
                </MuiButton>
              </Box>
            </Box>
          </Alert>
        )}

        {/* Subject & Description */}
        <Box sx={{ mb: 3 }}>
          <Typography variant="h6" color="text.primary" sx={{ mb: 1, fontWeight: 700 }}>
            {ticket.subject}
          </Typography>

          <Paper sx={{ p: 2, bgcolor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: 'block', mb: 0.5 }}>
              ORIGINAL DESCRIPTION
            </Typography>
            <Typography variant="body2" color="text.primary" sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>
              {ticket.description}
            </Typography>
          </Paper>
        </Box>

        {/* Attachments Section */}
        <Box sx={{ mb: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1, flexWrap: 'wrap', gap: 1 }}>
            <Typography variant="subtitle2" color="text.secondary" sx={{ fontWeight: 600 }}>
              ATTACHMENTS
            </Typography>
            {!isResolvedOrClosed && (
              <>
                <input
                  type="file"
                  id="drawer-add-files-input"
                  multiple
                  accept=".png,.jpg,.jpeg,.pdf,.txt,.log"
                  style={{ display: 'none' }}
                  onChange={handleUploadFiles}
                  disabled={uploadingFiles || normalAttachments.length >= 5}
                />
                <MuiButton
                  size="small"
                  variant="outlined"
                  onClick={() => document.getElementById('drawer-add-files-input')?.click()}
                  disabled={uploadingFiles || normalAttachments.length >= 5}
                  sx={{ textTransform: 'none', fontWeight: 600 }}
                >
                  {uploadingFiles ? 'Uploading...' : 'Add files'}
                </MuiButton>
              </>
            )}
          </Box>

          {isResolvedOrClosed && (
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1, fontStyle: 'italic' }}>
              This ticket is resolved. Files can no longer be added.
            </Typography>
          )}

          {loadingAttachments ? (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 1 }}>
              <CircularProgress size={18} />
              <Typography variant="caption" color="text.secondary">
                Loading attachments...
              </Typography>
            </Box>
          ) : normalAttachments.length === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
              No attachments.
            </Typography>
          ) : (
            <Stack spacing={1}>
              {normalAttachments.map((att) => (
                <Paper
                  key={att.id}
                  elevation={0}
                  sx={{
                    p: 1.5,
                    border: '1px solid #E2E8F0',
                    borderRadius: '8px',
                    bgcolor: '#F8FAFC',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 1.5
                  }}
                >
                  <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                    <Typography
                      variant="body2"
                      sx={{
                        fontWeight: 600,
                        color: 'text.primary',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {att.original_name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', overflowWrap: 'anywhere' }}>
                      {formatFileSize(att.size_bytes)} • Uploaded by {att.uploaded_by_name} • {formatDateTime(att.created_at)}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
                    {/\.(png|jpe?g)$/i.test(att.original_name) && (
                      <MuiButton
                        size="small"
                        variant="outlined"
                        onClick={() => setPreviewAttachment(att)}
                        sx={{ textTransform: 'none', fontWeight: 600 }}
                      >
                        View
                      </MuiButton>
                    )}
                    <MuiButton
                      size="small"
                      variant="outlined"
                      onClick={() => handleDownload(att)}
                      disabled={downloadingId === att.id}
                      sx={{ textTransform: 'none', fontWeight: 600 }}
                    >
                      {downloadingId === att.id ? 'Downloading...' : 'Download'}
                    </MuiButton>
                  </Box>
                </Paper>
              ))}
            </Stack>
          )}
        </Box>

        {/* Proof of resolution from technician (Read-only) */}
        {proofAttachments.length > 0 && (
          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1, fontWeight: 600 }}>
              Proof from the technician
            </Typography>
            <Stack spacing={1}>
              {proofAttachments.map((proof) => (
                <Paper
                  key={proof.id}
                  elevation={0}
                  sx={{
                    p: 1.5,
                    border: '1px solid #E2E8F0',
                    borderRadius: '8px',
                    bgcolor: '#F8FAFC',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 1.5,
                    flexWrap: 'wrap'
                  }}
                >
                  <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                    <Typography
                      variant="body2"
                      sx={{
                        fontWeight: 600,
                        color: 'text.primary',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {proof.original_name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', overflowWrap: 'anywhere' }}>
                      {formatFileSize(proof.size_bytes)} • Uploaded by {proof.uploaded_by_name} • {formatDateTime(proof.created_at)}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
                    <MuiButton
                      size="small"
                      variant="outlined"
                      onClick={() => setPreviewAttachment(proof)}
                      sx={{ textTransform: 'none', fontWeight: 600 }}
                    >
                      View
                    </MuiButton>
                    <MuiButton
                      size="small"
                      variant="outlined"
                      onClick={() => handleDownload(proof)}
                      disabled={downloadingId === proof.id}
                      sx={{ textTransform: 'none', fontWeight: 600 }}
                    >
                      {downloadingId === proof.id ? 'Downloading...' : 'Download'}
                    </MuiButton>
                  </Box>
                </Paper>
              ))}
            </Stack>
          </Box>
        )}

        <Divider sx={{ my: 2 }} />

        {/* Activity / Comments Timeline */}
        <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 2, fontWeight: 600 }}>
          UPDATES &amp; ACTIVITY TIMELINE
        </Typography>

        {loadingComments ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
            <CircularProgress size={24} />
          </Box>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mb: 1 }}>
            {visibleComments.length > 0 ? (
              visibleComments.map((comment) => {
                const isEndUser = comment.role === 'end_user';
                return (
                  <Paper
                    key={comment.id}
                    elevation={0}
                    sx={{
                      p: 2,
                      borderRadius: '10px',
                      border: '1px solid #E2E8F0',
                      bgcolor: isEndUser ? '#F8FAFC' : '#EEF2FF',
                      ml: isEndUser ? 2 : 0,
                      mr: isEndUser ? 0 : 2
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1, flexWrap: 'wrap', gap: 1 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Avatar
                          sx={{
                            width: 24,
                            height: 24,
                            fontSize: '0.75rem',
                            bgcolor: isEndUser ? 'primary.main' : 'secondary.main'
                          }}
                        >
                          {isEndUser ? 'EU' : 'IT'}
                        </Avatar>
                        <Typography variant="subtitle2" sx={{ fontSize: '0.85rem' }}>
                          {comment.sender_name}
                        </Typography>
                      </Box>
                      <Typography variant="caption" color="text.secondary">
                        {formatDateTime(comment.created_at)}
                      </Typography>
                    </Box>
                    <Typography variant="body2" color="text.primary" sx={{ overflowWrap: 'anywhere' }}>
                      {comment.text}
                    </Typography>
                  </Paper>
                );
              })
            ) : (
              <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                No replies yet. An IT support specialist will comment soon.
              </Typography>
            )}
          </Box>
        )}
      </Box>

      {/* ── 3) FOOTER — hide when closed ── */}
      {!isClosed && (
        <Box
          sx={{
            px: { xs: 2, sm: 3 },
            py: 2,
            borderTop: '1px solid',
            borderColor: 'divider',
            flexShrink: 0
          }}
        >
          <Input
            id="ticket-reply-text"
            multiline
            rows={2}
            placeholder="Add a reply or update for the technician..."
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            sx={{ mb: 1 }}
          />
          <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button
              variant="contained"
              size="small"
              onClick={handleSendReply}
              disabled={!replyText.trim() || sendingReply}
              loading={sendingReply}
            >
              Send Reply
            </Button>
          </Box>
        </Box>
      )}

      {/* Reopen Ticket Dialog */}
      <Dialog
        open={reopenDialogOpen}
        onClose={handleCloseReopenDialog}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: { borderRadius: '12px', p: 1 }
        }}
      >
        <DialogTitle sx={{ fontWeight: 700, pb: 1 }}>
          Reopen Ticket
        </DialogTitle>
        <DialogContent sx={{ pt: 1 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Please let us know why this ticket is not resolved. A technician will review your update and continue working on the issue.
          </Typography>

          {reopenError && (
            <Alert severity="error" icon={false} sx={{ mb: 2, borderRadius: '8px' }}>
              {reopenError}
            </Alert>
          )}

          <Input
            id="reopen-ticket-reason"
            label="What is still not working?"
            required
            multiline
            rows={4}
            value={reopenReason}
            onChange={(e) => {
              setReopenReason(e.target.value);
              if (reopenError) setReopenError('');
            }}
            placeholder="Explain what is still not working..."
            fullWidth
            slotProps={{
              htmlInput: {
                maxLength: 500
              }
            }}
          />
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 0.5 }}>
            <Typography variant="caption" color={reopenReason.length > 500 ? 'error.main' : 'text.secondary'}>
              {reopenReason.length}/500 characters
            </Typography>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, pt: 1, gap: 1 }}>
          <Button
            variant="outlined"
            onClick={handleCloseReopenDialog}
            disabled={reopeningTicket}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            color="primary"
            onClick={handleSubmitReopen}
            loading={reopeningTicket}
            disabled={reopeningTicket || reopenReason.trim().length < 3 || reopenReason.trim().length > 500}
          >
            Reopen ticket
          </Button>
        </DialogActions>
      </Dialog>

      {/* Image Preview Dialog */}
      <ImagePreviewDialog
        open={Boolean(previewAttachment)}
        attachment={previewAttachment}
        onClose={() => setPreviewAttachment(null)}
      />
    </Drawer>
  );
};

export default TicketDetailDrawer;
