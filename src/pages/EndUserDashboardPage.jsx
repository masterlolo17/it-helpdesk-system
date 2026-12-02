import React, { useState, useEffect, useMemo } from 'react';
import { Box, Container, Snackbar, Alert } from '@mui/material';
import { useAuth } from '../context/AuthContext';
import { ticketService } from '../services/ticketService';
import { attachmentService } from '../services/attachmentService';
import Navbar from '../components/dashboard/Navbar';
import WelcomeHeader from '../components/dashboard/WelcomeHeader';
import StatCards from '../components/dashboard/StatCards';
import TicketFilterBar from '../components/dashboard/TicketFilterBar';
import TicketTable from '../components/dashboard/TicketTable';
import SubmitTicketModal from '../components/dashboard/SubmitTicketModal';
import TicketDetailDrawer from '../components/dashboard/TicketDetailDrawer';
import LoadingState from '../components/common/LoadingState';
import './EndUserDashboardPage.css';

const EndUserDashboardPage = () => {
  const { user, logout } = useAuth();

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [showClosed, setShowClosed] = useState(false);

  // Modals & Drawers
  const [isSubmitOpen, setIsSubmitOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);

  // Feedback Snackbar
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  // Load tickets for logged in user
  const fetchTickets = async () => {
    if (!user) return [];
    setLoading(true);
    try {
      const data = await ticketService.getTicketsForUser();
      setTickets(data);
      setSelectedTicket((curr) => {
        if (!curr) return null;
        return data.find((t) => Number(t.id) === Number(curr.id)) || curr;
      });
      return data;
    } catch (err) {
      setSnackbar({
        open: true,
        message: 'Failed to load tickets: ' + (err.message || 'Unknown error'),
        severity: 'error'
      });
      return [];
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, [user]);

  // Open ticket drawer from notification
  const handleOpenTicket = async (ticketId) => {
    let found = tickets.find((t) => Number(t.id) === Number(ticketId));
    if (!found) {
      try {
        const fresh = await ticketService.getTicketsForUser();
        setTickets(fresh);
        found = fresh.find((t) => Number(t.id) === Number(ticketId));
      } catch (err) {
        // Silently ignore background fetch failure
      }
    }

    if (found) {
      setSelectedTicket(found);
    } else {
      setSnackbar({
        open: true,
        message: 'Ticket not found.',
        severity: 'error'
      });
    }
  };

  // Handle New Ticket Submission
  const handleTicketSubmit = async (ticketData) => {
    setSubmitting(true);
    try {
      const { subject, category, description, files } = ticketData;
      const res = await ticketService.createTicket({ subject, category, description });
      const newTicketId = res?.ticketId;

      if (files && files.length > 0 && newTicketId) {
        try {
          await attachmentService.uploadAttachments(newTicketId, files);
          setSnackbar({
            open: true,
            message: 'Ticket submitted successfully! An IT technician will review it soon.',
            severity: 'success'
          });
        } catch (uploadErr) {
          setSnackbar({
            open: true,
            message: `Ticket created, but attachments failed: ${uploadErr.message || 'Upload failed'}`,
            severity: 'warning'
          });
        }
      } else {
        setSnackbar({
          open: true,
          message: 'Ticket submitted successfully! An IT technician will review it soon.',
          severity: 'success'
        });
      }

      setIsSubmitOpen(false);
      // Refresh tickets list so new ticket appears immediately from API
      await fetchTickets();
    } catch (err) {
      setSnackbar({
        open: true,
        message: 'Failed to submit ticket: ' + (err.message || 'Error occurred'),
        severity: 'error'
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Filtered tickets memory cache
  const filteredTickets = useMemo(() => {
    return tickets.filter((ticket) => {
      // My Tickets hides Closed tickets by default unless showClosed is on
      if (!showClosed && ticket.status === 'Closed') {
        return false;
      }

      const ticketCode = ticket.ticket_code || String(ticket.id);
      const matchesSearch =
        ticket.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ticketCode.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCategory = categoryFilter === 'All' || ticket.category === categoryFilter;

      let matchesStatus = true;
      if (statusFilter === 'Resolved') {
        matchesStatus = ticket.status === 'Resolved' || ticket.status === 'Closed';
      } else if (statusFilter !== 'All') {
        matchesStatus = ticket.status === statusFilter;
      }

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [tickets, searchQuery, categoryFilter, statusFilter, showClosed]);

  // Stat summary card counts
  const counts = useMemo(() => {
    return {
      pending: tickets.filter((t) => t.status === 'Pending Review').length,
      inProgress: tickets.filter((t) => t.status === 'In Progress' || t.status === 'Assigned').length,
      resolved: tickets.filter((t) => t.status === 'Resolved' || t.status === 'Closed').length
    };
  }, [tickets]);

  return (
    <Box className="end-user-dashboard" sx={{ minHeight: '100vh', pb: 8 }}>
      <Navbar user={user} onLogout={() => logout('/login')} onOpenTicket={handleOpenTicket} showBrandIcon />

      <Container maxWidth={false} className="end-user-workspace" sx={{ mt: 4 }}>
        <WelcomeHeader
          userFullName={user?.full_name}
          onOpenSubmit={() => setIsSubmitOpen(true)}
        />

        <StatCards
          counts={counts}
          activeFilter={statusFilter}
          onFilterChange={setStatusFilter}
        />

        <TicketFilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          categoryFilter={categoryFilter}
          onCategoryChange={setCategoryFilter}
          statusFilter={statusFilter}
          onStatusChange={setStatusFilter}
          showClosed={showClosed}
          onShowClosedChange={setShowClosed}
        />

        {loading ? (
          <LoadingState message="Fetching your tickets..." minHeight={240} />
        ) : (
          <TicketTable
            tickets={filteredTickets}
            totalCount={tickets.length}
            onSelectTicket={setSelectedTicket}
            onOpenSubmit={() => setIsSubmitOpen(true)}
          />
        )}
      </Container>

      {/* Submit Ticket Modal */}
      <SubmitTicketModal
        open={isSubmitOpen}
        onClose={() => setIsSubmitOpen(false)}
        onSubmit={handleTicketSubmit}
        submitting={submitting}
      />

      {/* View Detail Drawer */}
      <TicketDetailDrawer
        ticket={selectedTicket}
        onClose={() => setSelectedTicket(null)}
        onRefreshTicket={fetchTickets}
        onShowToast={(message, severity = 'info') =>
          setSnackbar({ open: true, message, severity })
        }
      />

      {/* Toast Feedback */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: '100%', borderRadius: '8px' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default EndUserDashboardPage;
