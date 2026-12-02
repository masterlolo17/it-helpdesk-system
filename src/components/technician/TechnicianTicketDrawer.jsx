import React, { useState, useEffect } from 'react';
import {
  Drawer,
  Box,
  Typography,
  Divider,
  Paper,
  Stack,
  Avatar,
  MenuItem,
  Grid,
  Button as MuiButton,
  CircularProgress,
  Alert
} from '@mui/material';
import StatusBadge from '../common/StatusBadge';
import PriorityBadge from './PriorityBadge';
import Button from '../common/Button';
import Input from '../common/Input';
import ConfirmationDialog from '../common/ConfirmationDialog';
import { TICKET_PRIORITIES, TICKET_STATUSES } from '../../constants/ticketOptions';
import { commentService } from '../../services/commentService';
import { attachmentService } from '../../services/attachmentService';
import { formatDateTime } from '../../utils/formatDate';
import { formatFileSize } from '../../utils/formatFileSize';
import { formatDuration } from '../../utils/formatDuration';
import ImagePreviewDialog from '../common/ImagePreviewDialog';
import './TicketDetails.css';

const TechnicianTicketDrawer = ({
  ticket,
  technicians = [],
  currentUserId,
  currentUserRole,
  readOnly = false,
  onClose,
  onUpdatePriority,
  onUpdateStatus,
  onAssignToMe,
  onUnassign,
  onDownloadAttachment,
  onRefreshTicket,
  onShowToast
}) => {
  const [selectedPriority, setSelectedPriority] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [unassigning, setUnassigning] = useState(false);

  const [comments, setComments] = useState([]);
  const [loadingComments, setLoadingComments] = useState(false);

  const [attachments, setAttachments] = useState([]);
  const [loadingAttachments, setLoadingAttachments] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [previewAttachment, setPreviewAttachment] = useState(null);
  const [proofToDelete, setProofToDelete] = useState(null);
  const [attachmentToDelete, setAttachmentToDelete] = useState(null);
  const [selectedProofFiles, setSelectedProofFiles] = useState([]);
  const [uploadingProof, setUploadingProof] = useState(false);
  const [proofError, setProofError] = useState('');

  const [publicReplyText, setPublicReplyText] = useState('');
  const [internalNoteText, setInternalNoteText] = useState('');

  const [sendingReply, setSendingReply] = useState(false);
  const [sendingNote, setSendingNote] = useState(false);

  useEffect(() => {
    if (ticket) {
      const p = ticket.priority;
      const isValidPriority = p && p !== 'None' && p !== 'Not set' && p !== 'Needs triage' && p !== '-';
      setSelectedPriority(isValidPriority ? p : '');
      setSelectedStatus(ticket.status || 'Pending Review');
    }
  }, [ticket]);

  // Fetch comments and attachments whenever a ticket is opened
  useEffect(() => {
    setSelectedProofFiles([]);
    setProofError('');

    if (!ticket) {
      setComments([]);
      setAttachments([]);
      setPublicReplyText('');
      setInternalNoteText('');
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

    return () => { cancelled = true; };
  }, [ticket?.id]);

  if (!ticket) return null;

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

  const handleDeleteAttachment = async (att) => {
    setDeletingId(att.id);
    try {
      await attachmentService.deleteAttachment(att.id);
      if (onShowToast) {
        onShowToast('Attachment removed successfully.', 'success');
      }
      const data = await attachmentService.getAttachments(ticket.id);
      setAttachments(data);
    } catch (err) {
      if (onShowToast) {
        onShowToast('Failed to remove attachment: ' + err.message, 'error');
      }
    } finally {
      setDeletingId(null);
    }
  };

  // ── Ticket control handlers ──────────────────────────────────────────────

  const isClosed = ticket.status === 'Closed';

  const handlePriorityChange = async (e) => {
    if (readOnly || isClosed || !onUpdatePriority) return;
    const val = e.target.value;
    if (!val || val === 'Needs triage') return;
    setSelectedPriority(val);
    try {
      await onUpdatePriority(ticket.id, val);
    } catch (err) {
      const p = ticket.priority;
      const isValidPriority = p && p !== 'None' && p !== 'Not set' && p !== 'Needs triage' && p !== '-';
      setSelectedPriority(isValidPriority ? p : '');
      if (onShowToast) onShowToast(err.message, 'error');
      if (onRefreshTicket) onRefreshTicket();
    }
  };

  const handleStatusChange = async (e) => {
    if (readOnly || isClosed || !onUpdateStatus) return;
    const val = e.target.value;
    setSelectedStatus(val);
    try {
      await onUpdateStatus(ticket.id, val);
    } catch (err) {
      setSelectedStatus(ticket.status || 'Pending Review');
      if (onShowToast) onShowToast(err.message, 'error');
      if (onRefreshTicket) onRefreshTicket();
    }
  };

  const handleAssignToMeClick = async () => {
    if (readOnly || isClosed || !onAssignToMe) return;
    setAssigning(true);
    try {
      await onAssignToMe(ticket.id);
    } catch (err) {
      if (onShowToast) onShowToast(err.message, 'error');
      if (onRefreshTicket) onRefreshTicket();
    } finally {
      setAssigning(false);
    }
  };

  const handleUnassignClick = async () => {
    if (readOnly || isClosed || !onUnassign) return;
    setUnassigning(true);
    try {
      await onUnassign(ticket.id);
    } catch (err) {
      if (onShowToast) onShowToast(err.message, 'error');
      if (onRefreshTicket) onRefreshTicket();
    } finally {
      setUnassigning(false);
    }
  };

  // ── Comment / note handlers ──────────────────────────────────────────────

  const refreshComments = async () => {
    const data = await commentService.getComments(ticket.id);
    setComments(data);
  };

  const handleSendPublicReply = async () => {
    if (readOnly || isClosed) return;
    const trimmed = publicReplyText.trim();
    if (!trimmed) return;
    setSendingReply(true);
    try {
      await commentService.postComment(ticket.id, trimmed, false);
      setPublicReplyText('');
      await refreshComments();
    } catch (err) {
      if (onShowToast) onShowToast(err.message, 'error');
      if (onRefreshTicket) onRefreshTicket();
    } finally {
      setSendingReply(false);
    }
  };

  const handleSendInternalNote = async () => {
    if (readOnly || isClosed) return;
    const trimmed = internalNoteText.trim();
    if (!trimmed) return;
    setSendingNote(true);
    try {
      await commentService.postComment(ticket.id, trimmed, true);
      setInternalNoteText('');
      await refreshComments();
    } catch (err) {
      if (onShowToast) onShowToast(err.message, 'error');
      if (onRefreshTicket) onRefreshTicket();
    } finally {
      setSendingNote(false);
    }
  };

  if (!ticket) return null;

  const assignedId = ticket.assigned_to_id || ticket.assigned_to;
  const isUnassigned = !assignedId;
  const isAssignedToMe = Number(assignedId) === Number(currentUserId);
  const isAdmin = currentUserRole === 'admin';

  // Admins can always post public replies; technicians only if assigned to them
  const canPostPublicReply = isAdmin || isAssignedToMe;

  const assignedTechObj = technicians.find((t) => Number(t.id) === Number(assignedId));
  const assignedTechName = assignedTechObj
    ? assignedTechObj.full_name
    : (ticket.assigned_to_name && ticket.assigned_to_name !== 'Unassigned'
        ? ticket.assigned_to_name
        : (assignedId ? 'Former technician' : 'Unassigned'));

  const publicComments = comments.filter((c) => !c.is_internal);
  const internalNotes = comments.filter((c) => c.is_internal);

  const normalAttachments = attachments.filter((att) => !att.is_proof);
  const proofAttachments = attachments.filter((att) => att.is_proof);
  const hasProof = proofAttachments.length > 0;

  const canAddProof =
    !readOnly &&
    !isClosed &&
    isAssignedToMe &&
    (ticket.status === 'Assigned' || ticket.status === 'In Progress') &&
    proofAttachments.length < 3;

  const ALLOWED_PROOF_EXTS = ['.png', '.jpg', '.jpeg'];
  const MAX_PROOF_SIZE = 5 * 1024 * 1024;
  const MAX_PROOF_COUNT = 3;

  const handleProofFilesSelect = (e) => {
    setProofError('');
    const newFiles = Array.from(e.target.files || []);
    if (!newFiles.length) return;

    const totalCount = proofAttachments.length + selectedProofFiles.length + newFiles.length;
    if (totalCount > MAX_PROOF_COUNT) {
      setProofError(`A ticket can have at most ${MAX_PROOF_COUNT} proof images.`);
      e.target.value = '';
      return;
    }

    for (const f of newFiles) {
      const ext = '.' + f.name.split('.').pop().toLowerCase();
      if (!ALLOWED_PROOF_EXTS.includes(ext)) {
        setProofError('Proof must be an image (png, jpg, or jpeg).');
        e.target.value = '';
        return;
      }
      if (f.size > MAX_PROOF_SIZE) {
        setProofError(`"${f.name}" is too large (max 5 MB per file).`);
        e.target.value = '';
        return;
      }
    }

    setSelectedProofFiles((prev) => [...prev, ...newFiles]);
    e.target.value = '';
  };

  const handleRemovePendingProof = (idx) => {
    setSelectedProofFiles((prev) => prev.filter((_, i) => i !== idx));
    setProofError('');
  };

  const handleUploadProof = async () => {
    if (!selectedProofFiles.length) return;
    setUploadingProof(true);
    setProofError('');
    try {
      const res = await attachmentService.uploadProof(ticket.id, selectedProofFiles);
      setSelectedProofFiles([]);
      if (onShowToast) {
        onShowToast(res.message || 'Proof uploaded.', 'success');
      }
      const updated = await attachmentService.getAttachments(ticket.id);
      setAttachments(updated);
      if (onRefreshTicket) onRefreshTicket();
    } catch (err) {
      setProofError(err.message || 'Failed to upload proof.');
      if (onShowToast) {
        onShowToast(err.message, 'error');
      }
    } finally {
      setUploadingProof(false);
    }
  };

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <Drawer
      className="helpdesk-ticket-drawer"
      anchor="right"
      open={Boolean(ticket)}
      onClose={onClose}
      PaperProps={{
        className: 'helpdesk-ticket-drawer-paper',
        sx: {
          width: { xs: '100%', sm: 620 },
          maxWidth: '100vw',
          display: 'flex',
          flexDirection: 'column',
          height: '100%'
        }
      }}
    >
      {/* ── 1) HEADER ── */}
      <Box
        className="ticket-drawer-header"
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
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5, flexWrap: 'wrap' }}>
            <Typography className="ticket-drawer-id" variant="subtitle2" sx={{ color: 'primary.main', fontWeight: 700 }}>
              {ticket.ticket_code || ticket.id}
            </Typography>
            <PriorityBadge priority={ticket.priority} technicianStyle />
            <StatusBadge status={ticket.status} technicianStyle />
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
        className="ticket-drawer-content"
        sx={{
          flex: 1,
          overflowY: 'auto',
          overflowX: 'hidden',
          px: { xs: 2, sm: 3 },
          py: 2
        }}
      >
        {/* Closed notice */}
        {isClosed && (
          <Alert
            className="ticket-closed-banner"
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
            This ticket is closed and archived. It can no longer be changed.
          </Alert>
        )}

        {/* Read-only notice */}
        {readOnly && !isClosed && (
          <Alert
            className="ticket-readonly-banner"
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
            Read-only view. Tickets are handled by the Help Desk technicians.
          </Alert>
        )}

        {/* Requester Information Card */}
        <Paper className="ticket-requester-panel" sx={{ p: 2, mb: 3, bgcolor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px' }}>
          <Typography className="ticket-section-heading" variant="subtitle2" color="text.primary" sx={{ fontWeight: 700, display: 'block', mb: 1 }}>
            Requester information
          </Typography>
          <Grid container spacing={1.5}>
            <Grid item xs={12} sm={4}>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>Name</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
                {ticket.submitted_by_name || ticket.user_full_name || '-'}
              </Typography>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>Employee ID</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
                {ticket.submitted_by_employee_id || ticket.user_employee_id || '-'}
              </Typography>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>Email</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
                {ticket.submitted_by_email || ticket.user_email || '-'}
              </Typography>
            </Grid>
          </Grid>
        </Paper>

        {/* Technician Action / Management Controls */}
        <Paper className="ticket-controls-panel" sx={{ p: 2, mb: 3, border: '1px solid #C7D2FE', bgcolor: '#EEF2FF', borderRadius: '10px' }}>
          <Typography className="ticket-controls-heading" variant="subtitle2" color="primary.dark" sx={{ fontWeight: 700, display: 'block', mb: 1.5 }}>
            {readOnly ? 'Ticket status & assignment' : 'Technician controls'}
          </Typography>

          <Box
            className="ticket-controls-fields"
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 2,
              alignItems: 'center'
            }}
          >
            {/* Priority */}
            <Box sx={{ minWidth: 140, flex: '1 1 140px' }}>
              {readOnly ? (
                <Box>
                  <Typography className="ticket-control-label" variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: 'block', mb: 0.5 }}>
                    Priority
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                    {(!ticket.priority || ticket.priority === '-' || ticket.priority === 'None' || ticket.priority === 'Not set' || ticket.priority === 'Needs triage') ? 'Needs triage' : ticket.priority}
                  </Typography>
                </Box>
              ) : (
                <Box>
                  <Typography className="ticket-control-label" component="label" htmlFor="tech-drawer-priority">
                    Priority
                  </Typography>
                  <Input
                    id="tech-drawer-priority"
                    select
                    size="small"
                    value={selectedPriority}
                    onChange={handlePriorityChange}
                    disabled={isClosed}
                    SelectProps={{
                      displayEmpty: true,
                      renderValue: (val) => val || 'Needs triage'
                    }}
                    slotProps={{
                      select: {
                        displayEmpty: true,
                        renderValue: (val) => val || 'Needs triage'
                      }
                    }}
                    sx={{ minWidth: 140 }}
                  >
                    <MenuItem value="" disabled>
                      Needs triage
                    </MenuItem>
                    {TICKET_PRIORITIES.map((p) => (
                      <MenuItem key={p} value={p}>{p}</MenuItem>
                    ))}
                  </Input>
                </Box>
              )}
            </Box>

            {/* Status */}
            <Box sx={{ minWidth: 170, flex: '1 1 170px' }}>
              {readOnly ? (
                <Box>
                  <Typography className="ticket-control-label" variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: 'block', mb: 0.5 }}>
                    Status
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                    {ticket.status || 'Pending Review'}
                  </Typography>
                  {ticket.status === 'Resolved' && ticket.auto_close_minutes_left !== null && (
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5, fontSize: '0.75rem' }}>
                      {Number(ticket.auto_close_minutes_left) > 0
                        ? `Closes automatically in ${formatDuration(Number(ticket.auto_close_minutes_left) * 60)}.`
                        : 'Closing soon.'}
                    </Typography>
                  )}
                </Box>
              ) : (
                <Box>
                  <Typography className="ticket-control-label" component="label" htmlFor="tech-drawer-status">
                    Ticket status
                  </Typography>
                  <Input
                    id="tech-drawer-status"
                    select
                    size="small"
                    value={selectedStatus}
                    onChange={handleStatusChange}
                    disabled={isClosed}
                    sx={{ minWidth: 170 }}
                  >
                    {TICKET_STATUSES.filter((s) => s !== 'Closed').map((s) => {
                      const isResolved = s === 'Resolved';
                      const disabled = isResolved && !hasProof;
                      return (
                        <MenuItem key={s} value={s} disabled={disabled}>
                          {isResolved && !hasProof ? 'Resolved (Upload proof first)' : s}
                        </MenuItem>
                      );
                    })}
                  </Input>
                  {ticket.status === 'Resolved' && ticket.auto_close_minutes_left !== null && (
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75, fontSize: '0.75rem' }}>
                      {Number(ticket.auto_close_minutes_left) > 0
                        ? `Closes automatically in ${formatDuration(Number(ticket.auto_close_minutes_left) * 60)}.`
                        : 'Closing soon.'}
                    </Typography>
                  )}
                </Box>
              )}
            </Box>

            {/* Assignment */}
            <Box sx={{ minWidth: 160, flex: '1 1 160px' }}>
              {readOnly ? (
                <Box>
                  <Typography className="ticket-control-label" variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: 'block', mb: 0.5 }}>
                    Assignment
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{
                      fontWeight: 600,
                      color: isUnassigned ? 'text.secondary' : 'text.primary',
                      overflowWrap: 'anywhere'
                    }}
                  >
                    {isUnassigned ? 'Unassigned' : `Assigned to: ${assignedTechName}`}
                  </Typography>
                </Box>
              ) : (
                <>
                  <Typography className="ticket-control-label" variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: 'block', mb: 0.5 }}>
                    Assignment
                  </Typography>
                  {isUnassigned ? (
                    <Button
                      variant="contained"
                      color="primary"
                      size="small"
                      onClick={handleAssignToMeClick}
                      loading={assigning}
                      disabled={isClosed}
                      fullWidth
                      sx={{ py: 0.8 }}
                    >
                      Assign to Me
                    </Button>
                  ) : isAssignedToMe ? (
                    <Box>
                      <Paper elevation={0} sx={{ py: 0.8, px: 1.5, mb: 1, bgcolor: '#D1FAE5', border: '1px solid #A7F3D0', borderRadius: '6px' }}>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: '#047857' }}>
                          Assigned to: You
                        </Typography>
                      </Paper>
                      {ticket.status === 'Assigned' && (
                        Number(ticket.unassign_minutes_left) > 0 ? (
                          <>
                            <Button
                              variant="outlined"
                              color="error"
                              size="small"
                              onClick={handleUnassignClick}
                              loading={unassigning}
                              disabled={isClosed}
                              fullWidth
                              sx={{ py: 0.6, fontSize: '0.75rem', mb: 0.75 }}
                            >
                              Unassign
                            </Button>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              sx={{ display: 'block', fontSize: '0.75rem', lineHeight: 1.3 }}
                            >
                              You can return this ticket to the queue for another {formatDuration(Number(ticket.unassign_minutes_left) * 60)}.
                            </Typography>
                          </>
                        ) : (ticket.unassign_minutes_left === 0 || (ticket.unassign_minutes_left !== undefined && ticket.unassign_minutes_left !== null && Number(ticket.unassign_minutes_left) <= 0)) ? (
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ display: 'block', fontSize: '0.75rem', lineHeight: 1.3 }}
                          >
                            The unassign period has ended. Please work on this ticket.
                          </Typography>
                        ) : null
                      )}
                    </Box>
                  ) : (
                    <Paper elevation={0} sx={{ py: 0.8, px: 1.5, bgcolor: '#F1F5F9', border: '1px solid #CBD5E1', borderRadius: '6px' }}>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: '#334155', overflowWrap: 'anywhere' }}>
                        Assigned to: {assignedTechName}
                      </Typography>
                    </Paper>
                  )}
                </>
              )}
            </Box>
          </Box>
        </Paper>

        {/* Ticket Subject & Description */}
        <Box className="ticket-issue-section" sx={{ mb: 3 }}>
          <Typography className="ticket-issue-title" variant="h6" color="text.primary" sx={{ mb: 1, fontWeight: 700, overflowWrap: 'anywhere' }}>
            {ticket.subject}
          </Typography>

          <Paper className="ticket-description-panel" sx={{ p: 2, bgcolor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
            <Typography className="ticket-section-label" variant="subtitle2" color="text.secondary" sx={{ fontWeight: 600, display: 'block', mb: 0.5 }}>
              Issue description
            </Typography>
            <Typography variant="body2" color="text.primary" sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>
              {ticket.description}
            </Typography>
          </Paper>
        </Box>

        {/* Attachments Section */}
        <Box className="ticket-attachments-section" sx={{ mb: 3 }}>
          <Typography className="ticket-section-label" variant="subtitle2" color="text.secondary" sx={{ mb: 1, fontWeight: 600 }}>
            Attachments
          </Typography>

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
                    {att.can_delete && (
                      <MuiButton
                        size="small"
                        variant="outlined"
                        color="error"
                        onClick={() => setAttachmentToDelete(att)}
                        disabled={deletingId === att.id}
                        sx={{ textTransform: 'none', fontWeight: 600 }}
                      >
                        {deletingId === att.id ? 'Removing...' : 'Remove'}
                      </MuiButton>
                    )}
                  </Box>
                </Paper>
              ))}
            </Stack>
          )}
        </Box>

        <Divider sx={{ my: 2.5 }} />

        {/* Proof of Resolution Section */}
        <Box className="ticket-proof-section" sx={{ mb: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1, flexWrap: 'wrap', gap: 1 }}>
            <Typography className="ticket-section-label" variant="subtitle2" color="text.secondary" sx={{ fontWeight: 600 }}>
              Proof of resolution
            </Typography>
            {canAddProof && (
              <>
                <input
                  type="file"
                  id="tech-drawer-add-proof-input"
                  multiple
                  accept=".png,.jpg,.jpeg"
                  style={{ display: 'none' }}
                  onChange={handleProofFilesSelect}
                  disabled={uploadingProof}
                />
                <MuiButton
                  size="small"
                  variant="outlined"
                  onClick={() => document.getElementById('tech-drawer-add-proof-input')?.click()}
                  disabled={uploadingProof}
                  sx={{ textTransform: 'none', fontWeight: 600 }}
                >
                  Add proof
                </MuiButton>
              </>
            )}
          </Box>

          {!readOnly && (
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
              Required before the ticket can be marked Resolved. Attach a screenshot that shows the problem is fixed.
            </Typography>
          )}

          {/* Pending Proof Files to Upload */}
          {!readOnly && selectedProofFiles.length > 0 && (
            <Paper elevation={0} sx={{ p: 1.5, mb: 1.5, bgcolor: '#F0F9FF', border: '1px solid #BAE6FD', borderRadius: '8px' }}>
              <Typography variant="caption" sx={{ fontWeight: 700, color: '#0369A1', display: 'block', mb: 1 }}>
                Selected proof images ({selectedProofFiles.length}/3):
              </Typography>
              <Stack spacing={0.75} sx={{ mb: 1.5 }}>
                {selectedProofFiles.map((file, idx) => (
                  <Box key={idx} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {file.name} ({formatFileSize(file.size)})
                    </Typography>
                    <MuiButton
                      size="small"
                      color="error"
                      onClick={() => handleRemovePendingProof(idx)}
                      disabled={uploadingProof}
                      sx={{ textTransform: 'none', fontWeight: 600, minWidth: 'auto', p: 0.5 }}
                    >
                      Remove
                    </MuiButton>
                  </Box>
                ))}
              </Stack>
              <Button
                variant="contained"
                color="primary"
                size="small"
                onClick={handleUploadProof}
                loading={uploadingProof}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                Upload
              </Button>
            </Paper>
          )}

          {!readOnly && proofError && (
            <Typography variant="caption" color="error.main" sx={{ display: 'block', mb: 1.5, fontWeight: 500 }}>
              {proofError}
            </Typography>
          )}

          {loadingAttachments ? (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 1 }}>
              <CircularProgress size={18} />
              <Typography variant="caption" color="text.secondary">
                Loading proof images...
              </Typography>
            </Box>
          ) : proofAttachments.length === 0 ? (
            !readOnly && ticket.status !== 'Resolved' && ticket.status !== 'Closed' ? (
              <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                No proof uploaded yet. It is required before Resolved.
              </Typography>
            ) : (
              <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                No proof uploaded.
              </Typography>
            )
          ) : (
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
                    {!readOnly && proof.can_delete && (
                      <MuiButton
                        size="small"
                        variant="outlined"
                        color="error"
                        onClick={() => setProofToDelete(proof)}
                        disabled={deletingId === proof.id}
                        sx={{ textTransform: 'none', fontWeight: 600 }}
                      >
                        {deletingId === proof.id ? 'Removing...' : 'Remove'}
                      </MuiButton>
                    )}
                  </Box>
                </Paper>
              ))}
            </Stack>
          )}
        </Box>

        <Divider sx={{ my: 2.5 }} />

        {/* ── Internal Notes ── */}
        <Box className="ticket-internal-notes" sx={{ mb: 4, p: 2, bgcolor: '#FEF3C7', border: '1px solid #FCD34D', borderRadius: '12px' }}>
          <Typography variant="subtitle2" sx={{ color: '#B45309', fontWeight: 700, mb: 0.5 }}>
            Internal Notes (not visible to requester)
          </Typography>
          <Typography variant="caption" sx={{ color: '#92400E', display: 'block', mb: 2 }}>
            Troubleshooting records, escalation details, and technician-to-technician notes.
          </Typography>

          {loadingComments ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
              <CircularProgress size={20} sx={{ color: '#B45309' }} />
            </Box>
          ) : (
            <Stack spacing={1.5} sx={{ mb: 2 }}>
              {internalNotes.length > 0 ? (
                internalNotes.map((note) => (
                  <Paper
                    key={note.id}
                    elevation={0}
                    sx={{ p: 1.5, borderRadius: '8px', border: '1px solid #FDE68A', bgcolor: '#FFFFFF' }}
                  >
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5, flexWrap: 'wrap', gap: 1 }}>
                      <Typography variant="subtitle2" sx={{ fontSize: '0.82rem', color: '#B45309', fontWeight: 700 }}>
                        {note.sender_name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {formatDateTime(note.created_at)}
                      </Typography>
                    </Box>
                    <Typography variant="body2" color="text.primary" sx={{ overflowWrap: 'anywhere' }}>
                      {note.text}
                    </Typography>
                  </Paper>
                ))
              ) : (
                <Typography variant="body2" sx={{ fontStyle: 'italic', color: '#B45309', fontSize: '0.85rem' }}>
                  No internal notes recorded yet for this ticket.
                </Typography>
              )}
            </Stack>
          )}

          {/* Add Internal Note Input */}
          {!readOnly && !isClosed && (
            <Box>
              <Input
                id="tech-internal-note-input"
                multiline
                rows={2}
                placeholder="Write an internal note for technicians..."
                value={internalNoteText}
                onChange={(e) => setInternalNoteText(e.target.value)}
                sx={{ mb: 1, bgcolor: '#FFFFFF' }}
              />
              <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                <Button
                  variant="contained"
                  color="warning"
                  size="small"
                  onClick={handleSendInternalNote}
                  disabled={!internalNoteText.trim() || sendingNote}
                  loading={sendingNote}
                >
                  Save Internal Note
                </Button>
              </Box>
            </Box>
          )}
        </Box>

        <Divider sx={{ my: 2.5 }} />

        {/* ── Public Communication Thread ── */}
        <Typography className="ticket-public-heading" variant="subtitle2" color="text.secondary" sx={{ mb: 2, fontWeight: 600 }}>
          Public communication thread (visible to requester)
        </Typography>

        {loadingComments ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
            <CircularProgress size={24} />
          </Box>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mb: 1 }}>
            {publicComments.length > 0 ? (
              publicComments.map((comment) => {
                const isEndUser = comment.role === 'end_user';
                return (
                  <Paper
                    className={`ticket-public-message ${isEndUser ? 'is-requester' : 'is-staff'}`}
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
                No public messages yet.
              </Typography>
            )}
          </Box>
        )}
      </Box>

      {/* ── 3) FOOTER — only shown when NOT read-only and NOT closed ── */}
      {!readOnly && !isClosed && (
        <Box
          className="ticket-reply-footer"
          sx={{
            px: { xs: 2, sm: 3 },
            py: 2,
            borderTop: '1px solid',
            borderColor: 'divider',
            flexShrink: 0
          }}
        >
          <Typography variant="caption" color="text.secondary" sx={{ display: !canPostPublicReply ? 'block' : 'none', mb: 1, fontStyle: 'italic' }}>
            Only the assigned technician can reply to the requester.
          </Typography>
          <Input
            id="tech-public-reply-text"
            multiline
            rows={2}
            placeholder="Send a public update to requester..."
            value={publicReplyText}
            onChange={(e) => setPublicReplyText(e.target.value)}
            disabled={!canPostPublicReply}
            sx={{ mb: 1 }}
          />
          <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button
              variant="contained"
              size="small"
              onClick={handleSendPublicReply}
              disabled={!canPostPublicReply || !publicReplyText.trim() || sendingReply}
              loading={sendingReply}
            >
              Send Public Reply
            </Button>
          </Box>
        </Box>
      )}

      {/* Confirmation dialog for removing proof */}
      <ConfirmationDialog
        open={Boolean(proofToDelete)}
        title="Remove Proof"
        message={`Are you sure you want to remove "${proofToDelete?.original_name}"?`}
        confirmText="Remove"
        cancelText="Cancel"
        confirmColor="error"
        loading={deletingId === proofToDelete?.id}
        onConfirm={async () => {
          if (proofToDelete) {
            await handleDeleteAttachment(proofToDelete);
            setProofToDelete(null);
          }
        }}
        onCancel={() => setProofToDelete(null)}
      />

      {/* Confirmation dialog for removing attachment */}
      <ConfirmationDialog
        open={Boolean(attachmentToDelete)}
        title="Remove Attachment"
        message={`Are you sure you want to remove "${attachmentToDelete?.original_name}"?`}
        confirmText="Remove"
        cancelText="Cancel"
        confirmColor="error"
        loading={deletingId === attachmentToDelete?.id}
        onConfirm={async () => {
          if (attachmentToDelete) {
            await handleDeleteAttachment(attachmentToDelete);
            setAttachmentToDelete(null);
          }
        }}
        onCancel={() => setAttachmentToDelete(null)}
      />

      {/* Image Preview Dialog */}
      <ImagePreviewDialog
        open={Boolean(previewAttachment)}
        attachment={previewAttachment}
        onClose={() => setPreviewAttachment(null)}
      />
    </Drawer>
  );
};

export default TechnicianTicketDrawer;
