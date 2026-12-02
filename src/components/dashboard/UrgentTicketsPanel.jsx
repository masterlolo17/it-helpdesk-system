import React, { useMemo } from 'react';
import { Box, Paper, Typography } from '@mui/material';
import PriorityBadge from '../technician/PriorityBadge';
import StatusBadge from '../common/StatusBadge';
import { formatDuration } from '../../utils/formatDuration';

const getSubmittedAgo = (dateStr) => {
  if (!dateStr) return '-';
  const submittedTime = new Date(dateStr).getTime();
  if (isNaN(submittedTime)) return '-';
  const secondsAgo = Math.max(0, Math.floor((Date.now() - submittedTime) / 1000));
  return formatDuration(secondsAgo);
};

const UrgentTicketsPanel = ({
  tickets = [],
  currentUserId,
  onSelectTicket,
  technicianPresentation = false
}) => {
  // Filter and sort urgent tickets: Critical or High, not Resolved or Closed
  // Order: Critical first, then High; inside each group OLDEST ticket first (ascending timestamp)
  const urgentTickets = useMemo(() => {
    if (!tickets || !Array.isArray(tickets)) return [];

    const filtered = tickets.filter((t) => {
      const isUrgent = t.priority === 'Critical' || t.priority === 'High';
      const isOpen = t.status !== 'Resolved' && t.status !== 'Closed';
      return isUrgent && isOpen;
    });

    return filtered.sort((a, b) => {
      // 1. Critical first, then High
      if (a.priority === 'Critical' && b.priority !== 'Critical') return -1;
      if (a.priority !== 'Critical' && b.priority === 'Critical') return 1;

      // 2. Inside each group the OLDEST ticket first
      const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
      const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
      if (timeA !== timeB) {
        return timeA - timeB;
      }
      return Number(a.id) - Number(b.id);
    });
  }, [tickets]);

  const criticalCount = useMemo(
    () => urgentTickets.filter((t) => t.priority === 'Critical').length,
    [urgentTickets]
  );
  const highCount = useMemo(
    () => urgentTickets.filter((t) => t.priority === 'High').length,
    [urgentTickets]
  );

  return (
    <Paper
      className={technicianPresentation ? 'urgent-tickets-panel' : undefined}
      elevation={0}
      sx={{
        p: 2,
        borderRadius: '12px',
        border: '1px solid #E2E8F0',
        bgcolor: '#FFFFFF',
        maxHeight: '70vh',
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      {/* Header with Title and Small Counts */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          mb: 1.5,
          pb: 1.5,
          borderBottom: '1px solid #E2E8F0'
        }}
      >
        <Typography variant="h6" sx={{ fontWeight: 700, color: 'text.primary', fontSize: '1.05rem' }}>
          Urgent Tickets
        </Typography>
        <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, fontSize: '0.8rem' }}>
          Critical {criticalCount}, High {highCount}
        </Typography>
      </Box>

      {/* Internal scrollable list */}
      <Box
        sx={{
          overflowY: 'auto',
          pr: 0.5,
          display: 'flex',
          flexDirection: 'column',
          gap: 1.5,
          flex: 1
        }}
      >
        {urgentTickets.length === 0 ? (
          <Box sx={{ py: 4, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              No urgent tickets.
            </Typography>
          </Box>
        ) : (
          urgentTickets.map((ticket) => {
            const ticketIdText = ticket.ticket_code || `INC-2026-${ticket.id}`;
            const isUnassigned = !ticket.assigned_to_id || ticket.assigned_to_name === 'Unassigned';
            const isAssignedToCurrentUser =
              Boolean(currentUserId) && Number(ticket.assigned_to_id) === Number(currentUserId);

            return (
              <Paper
                key={ticket.id}
                component={technicianPresentation ? 'button' : 'div'}
                type={technicianPresentation ? 'button' : undefined}
                className={technicianPresentation ? 'urgent-ticket-item' : undefined}
                elevation={0}
                onClick={() => onSelectTicket && onSelectTicket(ticket)}
                sx={{
                  p: 1.5,
                  borderRadius: '8px',
                  border: '1px solid #E2E8F0',
                  bgcolor: '#FFFFFF',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease-in-out',
                  ...(technicianPresentation ? {
                    appearance: 'none',
                    width: '100%',
                    textAlign: 'left',
                    font: 'inherit'
                  } : {}),
                  '&:hover': {
                    bgcolor: '#F8FAFC',
                    borderColor: '#CBD5E1',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.04)'
                  }
                }}
              >
                {/* Top Row: Ticket ID + Time Ago */}
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    mb: 0.5
                  }}
                >
                  <Typography
                    variant="caption"
                    sx={{ fontWeight: 700, color: 'primary.main', fontFamily: 'monospace' }}
                  >
                    {ticketIdText}
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.75rem' }}>
                    {getSubmittedAgo(ticket.created_at || ticket.dateSubmitted)}
                  </Typography>
                </Box>

                {/* Subject: wrapped, at most 2 lines */}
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
                    lineHeight: 1.3,
                    mb: 1
                  }}
                >
                  {ticket.subject}
                </Typography>

                {/* Chips and Assignee */}
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 1
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                    <PriorityBadge priority={ticket.priority} size="small" technicianStyle={technicianPresentation} />
                    <StatusBadge status={ticket.status} size="small" technicianStyle={technicianPresentation} />
                  </Box>

                  <Box>
                    {isUnassigned ? (
                      <Typography variant="caption" sx={{ fontWeight: 700, color: '#DC2626' }}>
                        Unassigned
                      </Typography>
                    ) : isAssignedToCurrentUser ? (
                      <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.primary' }}>
                        You
                      </Typography>
                    ) : (
                      <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.primary' }}>
                        {ticket.assigned_to_name}
                      </Typography>
                    )}
                  </Box>
                </Box>
              </Paper>
            );
          })
        )}
      </Box>
    </Paper>
  );
};

export default UrgentTicketsPanel;
