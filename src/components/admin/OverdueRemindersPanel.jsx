import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Box,
  Paper,
  Typography,
  Checkbox,
  CircularProgress
} from '@mui/material';
import Button from '../common/Button';
import ConfirmationDialog from '../common/ConfirmationDialog';
import PriorityBadge from '../technician/PriorityBadge';
import { reminderService } from '../../services/reminderService';
import { formatDuration } from '../../utils/formatDuration';

const OverdueRemindersPanel = ({
  onShowToast,
  onSelectTicket,
  refreshKey
}) => {
  const [tickets, setTickets] = useState([]);
  const [afterHours, setAfterHours] = useState(24);
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const fetchOverdue = useCallback(async () => {
    try {
      const data = await reminderService.getOverdue();
      setAfterHours(data.afterHours || 24);
      const incomingTickets = data.tickets || [];
      setTickets(incomingTickets);

      // Keep only selected IDs that still exist and can still be reminded
      const validRemindableIds = new Set(
        incomingTickets.filter((t) => t.canRemind).map((t) => t.id)
      );
      setSelectedIds((prev) => prev.filter((id) => validRemindableIds.has(id)));
    } catch (err) {
      if (onShowToast) {
        onShowToast('Failed to load overdue tickets: ' + err.message, 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [onShowToast]);

  useEffect(() => {
    fetchOverdue();
  }, [fetchOverdue, refreshKey]);

  const remindableIds = useMemo(
    () => tickets.filter((t) => t.canRemind).map((t) => t.id),
    [tickets]
  );

  const handleToggleTicket = (id, checked) => {
    if (checked) {
      setSelectedIds((prev) => [...prev, id]);
    } else {
      setSelectedIds((prev) => prev.filter((item) => item !== id));
    }
  };

  const handleSelectAll = () => {
    const allSelected =
      remindableIds.length > 0 &&
      remindableIds.every((id) => selectedIds.includes(id));

    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds([...remindableIds]);
    }
  };

  const handleSendReminder = async () => {
    if (selectedIds.length === 0) return;
    setSending(true);
    try {
      const res = await reminderService.sendReminder(selectedIds);
      setConfirmOpen(false);
      setSelectedIds([]);
      if (onShowToast) {
        onShowToast(`Reminder sent to ${res.technicians} technician(s).`, 'success');
      }
      await fetchOverdue();
    } catch (err) {
      setConfirmOpen(false);
      if (onShowToast) {
        onShowToast(err.message || 'Failed to send reminder.', 'error');
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <Paper
        elevation={0}
        sx={{
          p: 2,
          borderRadius: '12px',
          border: '1px solid #E2E8F0',
          bgcolor: '#FFFFFF',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        {/* Title & Subtitle */}
        <Box sx={{ mb: 1.5, pb: 1.5, borderBottom: '1px solid #E2E8F0' }}>
          <Typography
            variant="h6"
            sx={{
              fontWeight: 700,
              color: 'text.primary',
              fontSize: '1.05rem',
              lineHeight: 1.2,
              mb: 0.5
            }}
          >
            Waiting for a technician
          </Typography>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: 'block', fontWeight: 500 }}
          >
            Unassigned for more than {afterHours} hours
          </Typography>
        </Box>

        {/* Scrollable list inside panel (maxHeight about 40vh) */}
        <Box
          sx={{
            maxHeight: '40vh',
            overflowY: 'auto',
            pr: 0.5,
            display: 'flex',
            flexDirection: 'column',
            gap: 1.5
          }}
        >
          {loading && tickets.length === 0 ? (
            <Box sx={{ py: 4, display: 'flex', justifyContent: 'center' }}>
              <CircularProgress size={24} />
            </Box>
          ) : tickets.length === 0 ? (
            <Box sx={{ py: 4, textAlign: 'center' }}>
              <Typography variant="body2" color="text.secondary">
                No ticket has waited more than {afterHours} hours without a technician.
              </Typography>
            </Box>
          ) : (
            tickets.map((ticket) => {
              const isSelected = selectedIds.includes(ticket.id);
              const ticketCode = `INC-2026-${ticket.id}`;
              const waitingDuration = formatDuration(ticket.waitingMinutes * 60);
              const remindedAgoText =
                !ticket.canRemind
                  ? `Reminded ${formatDuration((ticket.remindedMinutesAgo ?? 0) * 60)} ago`
                  : null;

              return (
                <Paper
                  key={ticket.id}
                  elevation={0}
                  sx={{
                    p: 1.5,
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    bgcolor: isSelected ? '#F0F9FF' : '#FFFFFF',
                    borderColor: isSelected ? '#BAE6FD' : '#E2E8F0',
                    transition: 'all 0.15s ease-in-out',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 0.75
                  }}
                >
                  {/* Top row: Checkbox, Ticket ID, Priority chip, Waiting time */}
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 1
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Checkbox
                        size="small"
                        checked={isSelected}
                        disabled={!ticket.canRemind}
                        onChange={(e) => handleToggleTicket(ticket.id, e.target.checked)}
                        sx={{ p: 0 }}
                        inputProps={{ 'aria-label': `Select ticket ${ticketCode}` }}
                      />
                      <Typography
                        variant="caption"
                        sx={{
                          fontWeight: 700,
                          color: 'primary.main',
                          fontFamily: 'monospace',
                          cursor: onSelectTicket ? 'pointer' : 'default'
                        }}
                        onClick={() => onSelectTicket && onSelectTicket(ticket)}
                      >
                        {ticketCode}
                      </Typography>
                      <PriorityBadge priority={ticket.priority} size="small" />
                    </Box>
                    <Typography
                      variant="caption"
                      sx={{
                        color: 'text.secondary',
                        fontSize: '0.75rem',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {waitingDuration}
                    </Typography>
                  </Box>

                  {/* Middle row: Subject (max 2 lines, wrapped) */}
                  <Typography
                    variant="body2"
                    sx={{
                      fontWeight: 600,
                      color: 'text.primary',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      overflowWrap: 'anywhere',
                      lineHeight: 1.35
                    }}
                  >
                    {ticket.subject}
                  </Typography>

                  {/* Bottom row: When canRemind is false, show small muted text "Reminded <duration> ago" */}
                  {!ticket.canRemind && (
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ fontSize: '0.75rem' }}
                    >
                      {remindedAgoText}
                    </Typography>
                  )}
                </Paper>
              );
            })
          )}
        </Box>

        {/* Footer Text Buttons */}
        <Box
          sx={{
            mt: 2,
            pt: 1.5,
            borderTop: '1px solid #E2E8F0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 1,
            flexWrap: 'wrap'
          }}
        >
          <Button
            variant="text"
            size="small"
            onClick={handleSelectAll}
            disabled={remindableIds.length === 0}
            sx={{ textTransform: 'none', fontWeight: 600, minWidth: 'auto', px: 1 }}
          >
            Select all
          </Button>
          <Button
            variant="contained"
            color="primary"
            size="small"
            onClick={() => setConfirmOpen(true)}
            disabled={selectedIds.length === 0 || sending}
            loading={sending}
            sx={{ textTransform: 'none', fontWeight: 600 }}
          >
            Remind technicians ({selectedIds.length})
          </Button>
        </Box>
      </Paper>

      {/* Confirmation Dialog */}
      <ConfirmationDialog
        className="admin-dialog"
        open={confirmOpen}
        title="Remind Technicians"
        message={`Send a reminder email to all active technicians about ${selectedIds.length} ticket(s)?`}
        confirmText="Send"
        cancelText="Cancel"
        confirmColor="primary"
        loading={sending}
        onConfirm={handleSendReminder}
        onCancel={() => !sending && setConfirmOpen(false)}
      />
    </>
  );
};

export default OverdueRemindersPanel;

