import React, { useState, useEffect, useMemo } from 'react';
import { Box, Typography, Paper } from '@mui/material';
import { ticketService } from '../../services/ticketService';
import TechnicianFilterBar from '../technician/TechnicianFilterBar';
import TechnicianTicketTable from '../technician/TechnicianTicketTable';
import TechnicianTicketDrawer from '../technician/TechnicianTicketDrawer';
import UrgentTicketsPanel from '../dashboard/UrgentTicketsPanel';
import OverdueRemindersPanel from './OverdueRemindersPanel';
import LoadingState from '../common/LoadingState';
import Button from '../common/Button';
import { getTicketTabs, filterTickets } from '../../constants/ticketTabs';
import { sortTickets } from '../../utils/ticketSort';

function getLocalDateString(dateInput) {
  if (!dateInput) return null;
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return null;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const AdminTicketsTab = ({ currentUserId, onShowToast }) => {
  const [tickets, setTickets] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);

  // Tabs & Filters
  const [activeTab, setActiveTab] = useState('Open');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Date Range Filters State
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  // Selected Detail Drawer
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const fetchTicketsAndTechs = async (isInitial = false) => {
    if (isInitial) setLoading(true);
    try {
      const [allTickets, techList] = await Promise.all([
        ticketService.getAllTickets(),
        ticketService.getTechnicians()
      ]);

      const mappedTickets = allTickets.map((t) => {
        const assignedId = t.assigned_to_id || t.assigned_to;
        if (!assignedId) {
          return {
            ...t,
            assigned_to_id: null,
            assigned_to_name: 'Unassigned'
          };
        }
        const techObj = techList.find((tech) => Number(tech.id) === Number(assignedId));
        return {
          ...t,
          assigned_to_id: assignedId,
          assigned_to_name: techObj ? techObj.full_name : 'Former technician'
        };
      });

      setTickets(mappedTickets);
      setSelectedTicket((curr) => {
        if (!curr) return null;
        return mappedTickets.find((t) => Number(t.id) === Number(curr.id)) || curr;
      });
      setTechnicians(techList);
      setRefreshKey((k) => k + 1);
    } catch (err) {
      if (onShowToast) {
        onShowToast('Failed to load tickets: ' + (err.message || 'Error'), 'error');
      }
    } finally {
      if (isInitial) setLoading(false);
    }
  };

  useEffect(() => {
    fetchTicketsAndTechs(true);

    const interval = setInterval(() => {
      fetchTicketsAndTechs(false);
    }, 60000);

    return () => clearInterval(interval);
  }, []);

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

  const tabs = useMemo(() => getTicketTabs('admin', tabCounts), [tabCounts]);

  const isDateRangeInvalid = Boolean(fromDate && toDate && fromDate > toDate);

  const handleSetToday = () => {
    const today = getLocalDateString(new Date());
    setFromDate(today);
    setToDate(today);
  };

  const handleSetLast7Days = () => {
    const now = new Date();
    const to = getLocalDateString(now);
    const fromD = new Date(now);
    fromD.setDate(now.getDate() - 6);
    const from = getLocalDateString(fromD);
    setFromDate(from);
    setToDate(to);
  };

  const handleSetLast30Days = () => {
    const now = new Date();
    const to = getLocalDateString(now);
    const fromD = new Date(now);
    fromD.setDate(now.getDate() - 29);
    const from = getLocalDateString(fromD);
    setFromDate(from);
    setToDate(to);
  };

  const handleClearDates = () => {
    setFromDate('');
    setToDate('');
  };

  // Compute filtered tickets using shared filter and sorting helpers + local calendar date filter
  const filteredTickets = useMemo(() => {
    let filtered = filterTickets(tickets, {
      tab: activeTab,
      currentUserId,
      searchQuery,
      categoryFilter,
      priorityFilter,
      statusFilter
    });

    if (!isDateRangeInvalid && (fromDate || toDate)) {
      filtered = filtered.filter((t) => {
        const raw = t.raw_created_at || t.created_at;
        const local = getLocalDateString(raw);
        if (!local) return true;
        if (fromDate && local < fromDate) return false;
        if (toDate && local > toDate) return false;
        return true;
      });
    }

    return sortTickets(filtered, activeTab);
  }, [
    tickets,
    activeTab,
    currentUserId,
    searchQuery,
    categoryFilter,
    priorityFilter,
    statusFilter,
    fromDate,
    toDate,
    isDateRangeInvalid
  ]);

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, color: 'text.primary', mb: 0.5 }}>
          Ticket Queue
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Read-only view of IT help desk tickets. System administrators monitor activity without modifying tickets.
        </Typography>
      </Box>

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

      {/* Submitted between Row */}
      <Paper
        elevation={0}
        sx={{
          p: 2,
          mb: 3,
          borderRadius: '10px',
          border: '1px solid #E2E8F0',
          bgcolor: '#FFFFFF',
          display: 'flex',
          flexDirection: 'column',
          gap: 1.5
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 2
          }}
        >
          {/* Left: Date filters & Presets & Count */}
          <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1.5 }}>
            <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.secondary' }}>
              Submitted between:
            </Typography>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <input
                type="date"
                aria-label="From date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                style={{
                  padding: '6px 10px',
                  borderRadius: '6px',
                  border: '1px solid #CBD5E1',
                  fontSize: '0.875rem',
                  fontFamily: 'inherit',
                  backgroundColor: '#FFFFFF',
                  color: '#0F172A'
                }}
              />
              <Typography variant="body2" color="text.secondary">
                to
              </Typography>
              <input
                type="date"
                aria-label="To date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                style={{
                  padding: '6px 10px',
                  borderRadius: '6px',
                  border: '1px solid #CBD5E1',
                  fontSize: '0.875rem',
                  fontFamily: 'inherit',
                  backgroundColor: '#FFFFFF',
                  color: '#0F172A'
                }}
              />
            </Box>

            {/* Presets */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexWrap: 'wrap' }}>
              <Button
                size="small"
                variant="outlined"
                color="inherit"
                onClick={handleSetToday}
                sx={{ py: 0.5, px: 1, fontSize: '0.75rem', minWidth: 'auto', textTransform: 'none' }}
              >
                Today
              </Button>
              <Button
                size="small"
                variant="outlined"
                color="inherit"
                onClick={handleSetLast7Days}
                sx={{ py: 0.5, px: 1, fontSize: '0.75rem', minWidth: 'auto', textTransform: 'none' }}
              >
                Last 7 days
              </Button>
              <Button
                size="small"
                variant="outlined"
                color="inherit"
                onClick={handleSetLast30Days}
                sx={{ py: 0.5, px: 1, fontSize: '0.75rem', minWidth: 'auto', textTransform: 'none' }}
              >
                Last 30 days
              </Button>
              <Button
                size="small"
                variant="text"
                color="inherit"
                onClick={handleClearDates}
                sx={{ py: 0.5, px: 1, fontSize: '0.75rem', minWidth: 'auto', textTransform: 'none' }}
              >
                Clear
              </Button>
            </Box>

            {/* Showing N of M tickets */}
            <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary', ml: { xs: 0, sm: 1 } }}>
              Showing {filteredTickets.length} of {tickets.length} tickets
            </Typography>
          </Box>
        </Box>

        {/* Inline error when From > To */}
        {isDateRangeInvalid && (
          <Typography variant="caption" color="error.main" sx={{ fontWeight: 600 }}>
            The start date must not be after the end date.
          </Typography>
        )}
      </Paper>

      {/* Tickets Table & Urgent Tickets Panel */}
      {loading ? (
        <LoadingState message="Loading ticket queue..." minHeight={260} />
      ) : (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 8fr) minmax(0, 4fr)' },
            gap: 3,
            alignItems: 'start',
            width: '100%'
          }}
        >
          <Box sx={{ order: { xs: 2, lg: 1 }, minWidth: 0 }}>
            <TechnicianTicketTable
              key={`admin_table_${fromDate}_${toDate}`}
              tickets={filteredTickets}
              totalCount={tickets.length}
              onSelectTicket={setSelectedTicket}
            />
          </Box>

          <Box
            sx={{
              order: { xs: 1, lg: 2 },
              position: { lg: 'sticky' },
              top: { lg: 84 },
              minWidth: 0,
              display: 'flex',
              flexDirection: 'column',
              gap: 3
            }}
          >
            <UrgentTicketsPanel
              tickets={tickets}
              currentUserId={currentUserId}
              onSelectTicket={setSelectedTicket}
            />
            <OverdueRemindersPanel
              onShowToast={onShowToast}
              onSelectTicket={setSelectedTicket}
              refreshKey={refreshKey}
            />
          </Box>
        </Box>
      )}

      {/* Read-Only Ticket Detail Drawer */}
      <TechnicianTicketDrawer
        ticket={selectedTicket}
        technicians={technicians}
        currentUserId={currentUserId}
        currentUserRole="admin"
        readOnly={true}
        onClose={() => setSelectedTicket(null)}
        onRefreshTicket={fetchTicketsAndTechs}
        onShowToast={onShowToast}
      />
    </Box>
  );
};

export default AdminTicketsTab;
