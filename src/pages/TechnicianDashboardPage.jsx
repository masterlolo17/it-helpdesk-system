import React, { useState, useEffect, useMemo } from 'react';
import { Box, Container, Typography, Snackbar, Alert } from '@mui/material';
import { useAuth } from '../context/AuthContext';
import { ticketService } from '../services/ticketService';
import Navbar from '../components/dashboard/Navbar';
import TechnicianStatCards from '../components/technician/TechnicianStatCards';
import TechnicianFilterBar from '../components/technician/TechnicianFilterBar';
import TechnicianTicketTable from '../components/technician/TechnicianTicketTable';
import TechnicianTicketDrawer from '../components/technician/TechnicianTicketDrawer';
import UrgentTicketsPanel from '../components/dashboard/UrgentTicketsPanel';
import LoadingState from '../components/common/LoadingState';
import { getTicketTabs, filterTickets } from '../constants/ticketTabs';
import { sortTickets } from '../utils/ticketSort';
import './TechnicianDashboardPage.css';

const TechnicianDashboardPage = () => {
  const { user, logout } = useAuth();

  const [tickets, setTickets] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);

  // Tabs & Filters
  const [activeTab, setActiveTab] = useState('Open');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Selected Detail Drawer
  const [selectedTicket, setSelectedTicket] = useState(null);

  // Feedback Toast
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  // Fetch all tickets & technicians from backend API
  const fetchTicketsAndTechs = async (selectedIdToKeep = null) => {
    try {
      const [allTickets, techList] = await Promise.all([
        ticketService.getAllTickets(),
        ticketService.getTechnicians()
      ]);

      const mappedTickets = allTickets.map((t) => {
        const assignedId = t.assigned_to_id || t.assigned_to;
        const techObj = techList.find((tech) => Number(tech.id) === Number(assignedId));
        return {
          ...t,
          assigned_to_id: assignedId,
          assigned_to_name: techObj ? techObj.full_name : (assignedId ? `Tech #${assignedId}` : 'Unassigned')
        };
      });

      setTickets(mappedTickets);
      setTechnicians(techList);

      if (selectedIdToKeep) {
        const updatedSelected = mappedTickets.find((t) => t.id === selectedIdToKeep);
        if (updatedSelected) {
          setSelectedTicket((prev) => ({
            ...updatedSelected,
            comments: prev?.comments || updatedSelected.comments || []
          }));
        }
      }

      return mappedTickets;
    } catch (err) {
      setSnackbar({
        open: true,
        message: 'Failed to load technician dashboard: ' + (err.message || 'Error'),
        severity: 'error'
      });
      return [];
    }
  };

  const loadDashboardData = async () => {
    setLoading(true);
    await fetchTicketsAndTechs();
    setLoading(false);
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  // Open ticket drawer from notification
  const handleOpenTicket = async (ticketId) => {
    if (!ticketId) return;
    let found = tickets.find((t) => Number(t.id) === Number(ticketId));
    if (!found) {
      try {
        const fresh = await fetchTicketsAndTechs();
        if (Array.isArray(fresh)) {
          found = fresh.find((t) => Number(t.id) === Number(ticketId));
        }
      } catch (err) {
        // Silently ignore background error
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

  // Update Priority Action (PATCH /api/tickets/:id)
  const handleUpdatePriority = async (ticketId, newPriority) => {
    try {
      await ticketService.updateTicketPriority(ticketId, newPriority);
      await fetchTicketsAndTechs(ticketId);
      setSnackbar({
        open: true,
        message: `Priority updated to ${newPriority}`,
        severity: 'success'
      });
    } catch (err) {
      setSnackbar({
        open: true,
        message: 'Failed to update priority: ' + err.message,
        severity: 'error'
      });
      await fetchTicketsAndTechs(ticketId);
    }
  };

  // Update Status Action (PATCH /api/tickets/:id)
  const handleUpdateStatus = async (ticketId, newStatus) => {
    try {
      await ticketService.updateTicketStatus(ticketId, newStatus);
      await fetchTicketsAndTechs(ticketId);
      setSnackbar({
        open: true,
        message: `Status updated to ${newStatus}`,
        severity: 'success'
      });
    } catch (err) {
      setSnackbar({
        open: true,
        message: 'Failed to update status: ' + err.message,
        severity: 'error'
      });
      await fetchTicketsAndTechs(ticketId);
    }
  };

  // Assign Ticket to Self Action (PATCH /api/tickets/:id with body { assignToMe: true })
  const handleAssignToMe = async (ticketId) => {
    try {
      await ticketService.assignToMe(ticketId);
      await fetchTicketsAndTechs(ticketId);
      setSnackbar({
        open: true,
        message: 'Ticket assigned to you.',
        severity: 'success'
      });
    } catch (err) {
      setSnackbar({
        open: true,
        message: 'Failed to assign ticket: ' + err.message,
        severity: 'error'
      });
      await fetchTicketsAndTechs(ticketId);
    }
  };

  // Unassign Ticket Action (PATCH /api/tickets/:id with body { unassign: true })
  // Only succeeds when ticket status is exactly "Assigned"
  const handleUnassign = async (ticketId) => {
    try {
      await ticketService.unassignTicket(ticketId);
      await fetchTicketsAndTechs(ticketId);
      setSnackbar({
        open: true,
        message: 'Ticket unassigned and returned to Pending Review.',
        severity: 'info'
      });
    } catch (err) {
      // Backend returns 400 when status is already In Progress or further
      setSnackbar({
        open: true,
        message: err.message || 'Failed to unassign ticket.',
        severity: 'error'
      });
      // Refresh to ensure UI state matches backend
      await fetchTicketsAndTechs(ticketId);
    }
  };

  const handleDownloadAttachment = (fileName) => {
    setSnackbar({
      open: true,
      message: `Downloading file: ${fileName}...`,
      severity: 'info'
    });
  };

  // Compute stat card totals
  const counts = useMemo(() => {
    return {
      unassigned: tickets.filter(
        (t) => (!t.assigned_to_id || t.assigned_to_name === 'Unassigned') && t.status !== 'Closed'
      ).length,
      assignedToMe: tickets.filter(
        (t) => Number(t.assigned_to_id) === Number(user?.id) && (t.status === 'Assigned' || t.status === 'In Progress')
      ).length,
      inProgress: tickets.filter((t) => t.status === 'In Progress' || t.status === 'Assigned').length,
      resolvedToday: tickets.filter((t) => t.status === 'Resolved').length
    };
  }, [tickets, user]);

  // Compute tab counts for Open and Unassigned labels
  const tabCounts = useMemo(() => {
    const openCount = tickets.filter(
      (t) => t.status === 'Pending Review' || t.status === 'Assigned' || t.status === 'In Progress'
    ).length;
    const unassignedCount = tickets.filter(
      (t) => (!t.assigned_to_id || t.assigned_to_name === 'Unassigned') && t.status !== 'Closed'
    ).length;
    return { openCount, unassignedCount };
  }, [tickets]);

  const tabs = useMemo(() => getTicketTabs('technician', tabCounts), [tabCounts]);

  // Compute filtered tickets using shared filter and sorting helpers
  const filteredTickets = useMemo(() => {
    const filtered = filterTickets(tickets, {
      tab: activeTab,
      currentUserId: user?.id,
      searchQuery,
      categoryFilter,
      priorityFilter,
      statusFilter
    });
    return sortTickets(filtered, activeTab);
  }, [tickets, activeTab, user?.id, searchQuery, categoryFilter, priorityFilter, statusFilter]);

  return (
    <Box className="technician-page" sx={{ minHeight: '100vh', pb: 8 }}>
      <Navbar user={user} onLogout={() => logout('/staff/login')} onOpenTicket={handleOpenTicket} showBrandIcon />

      <Container maxWidth="xl" sx={{ mt: 4, px: { xs: 2, sm: 3, md: 4 } }}>
        {/* Header Title */}
        <Box sx={{ mb: 3.5 }}>
          <Typography component="h1" className="technician-page-title">
            Technician Support Portal
          </Typography>
          <Typography className="technician-page-description">
            Manage incoming IT tickets, assign priorities, update resolution statuses, and communicate with employees.
          </Typography>
        </Box>

        {/* Summary Stat Cards */}
        <TechnicianStatCards
          counts={counts}
          activeTab={activeTab}
          onTabSelect={setActiveTab}
        />

        {/* Tabs and Filter Controls */}
        <TechnicianFilterBar
          tabs={tabs}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          categoryFilter={categoryFilter}
          onCategoryChange={setCategoryFilter}
          priorityFilter={priorityFilter}
          onPriorityChange={setPriorityFilter}
          statusFilter={statusFilter}
          onStatusChange={setStatusFilter}
        />

        {/* Tickets Table & Urgent Tickets Panel */}
        {loading ? (
          <LoadingState message="Loading technician ticket queue..." minHeight={260} />
        ) : (
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 2.55fr) minmax(280px, 1fr)' },
              gap: 3,
              alignItems: 'start',
              width: '100%'
            }}
          >
            <Box sx={{ order: { xs: 1, lg: 1 }, minWidth: 0 }}>
              <TechnicianTicketTable
                tickets={filteredTickets}
                totalCount={tickets.length}
                onSelectTicket={setSelectedTicket}
                technicianStyle
              />
            </Box>

            <Box
              sx={{
                order: { xs: 2, lg: 2 },
                position: { lg: 'sticky' },
                top: { lg: 84 },
                minWidth: 0
              }}
            >
              <UrgentTicketsPanel
                tickets={tickets}
                currentUserId={user?.id}
                onSelectTicket={setSelectedTicket}
                technicianPresentation
              />
            </Box>
          </Box>
        )}
      </Container>

      {/* Ticket Detail Drawer */}
      <TechnicianTicketDrawer
        ticket={selectedTicket}
        technicians={technicians}
        currentUserId={user?.id}
        currentUserRole={user?.role}
        onClose={() => setSelectedTicket(null)}
        onUpdatePriority={handleUpdatePriority}
        onUpdateStatus={handleUpdateStatus}
        onAssignToMe={handleAssignToMe}
        onUnassign={handleUnassign}
        onRefreshTicket={() => fetchTicketsAndTechs(selectedTicket?.id)}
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

export default TechnicianDashboardPage;
