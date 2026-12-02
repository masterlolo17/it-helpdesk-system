import React, { useState, useEffect } from 'react';
import {
  TableContainer,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Paper,
  Typography,
  TablePagination,
  Box
} from '@mui/material';
import StatusBadge from '../common/StatusBadge';
import PriorityBadge from './PriorityBadge';
import Button from '../common/Button';
import EmptyState from '../common/EmptyState';

const TechnicianTicketTable = ({ tickets, onSelectTicket, totalCount, technicianStyle = false }) => {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);

  useEffect(() => {
    setPage(0);
  }, [tickets]);

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const paginatedTickets = tickets.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  return (
    <TableContainer className={technicianStyle ? 'technician-ticket-table' : undefined} component={Paper} sx={{ borderRadius: '12px', border: '1px solid #E2E8F0', overflowX: 'auto' }}>
      <Table sx={{ minWidth: 900 }}>
        <TableHead sx={{ bgcolor: '#F8FAFC' }}>
          <TableRow>
            <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>Ticket ID</TableCell>
            <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>Subject</TableCell>
            <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>Submitted By</TableCell>
            <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>Category</TableCell>
            <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>Priority</TableCell>
            <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>Status</TableCell>
            <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>Assigned To</TableCell>
            <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>Date Submitted</TableCell>
            <TableCell align="right" sx={{ fontWeight: 600, color: 'text.secondary' }}>Action</TableCell>
          </TableRow>
        </TableHead>

        <TableBody>
          {paginatedTickets.length > 0 ? (
            paginatedTickets.map((ticket) => (
              <TableRow
                key={ticket.id}
                hover
                sx={{ '&:last-child td, &:last-child th': { border: 0 } }}
              >
                <TableCell sx={{ fontWeight: 600, color: 'primary.main' }}>
                  {ticket.ticket_code || ticket.id}
                </TableCell>
                <TableCell sx={{ maxWidth: 280 }}>
                  <Typography variant="body2" sx={{ fontWeight: 500, color: 'text.primary' }} noWrap>
                    {ticket.subject}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary', lineHeight: 1.2 }}>
                      {ticket.user_full_name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {ticket.user_department || 'End User'}
                    </Typography>
                  </Box>
                </TableCell>
                <TableCell>
                  <Typography variant="body2" color="text.secondary">
                    {ticket.category}
                  </Typography>
                </TableCell>
                <TableCell>
                  <PriorityBadge priority={ticket.priority} technicianStyle={technicianStyle} />
                </TableCell>
                <TableCell>
                  <StatusBadge status={ticket.status} technicianStyle={technicianStyle} />
                </TableCell>
                <TableCell>
                  <Typography
                    variant="body2"
                    sx={{
                      fontWeight: ticket.assigned_to_name === 'Unassigned' ? 400 : 600,
                      color: ticket.assigned_to_name === 'Unassigned' ? 'text.secondary' : 'text.primary'
                    }}
                  >
                    {ticket.assigned_to_name || 'Unassigned'}
                  </Typography>
                </TableCell>
                <TableCell sx={{ fontSize: '0.82rem', color: 'text.secondary' }}>
                  {ticket.created_at || ticket.dateSubmitted}
                </TableCell>
                <TableCell align="right">
                  <Button
                    size="small"
                    variant="outlined"
                    color="inherit"
                    onClick={() => onSelectTicket(ticket)}
                    sx={{ borderColor: '#CBD5E1', color: 'text.primary' }}
                  >
                    View
                  </Button>
                </TableCell>
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={9} align="center" sx={{ py: 4 }}>
                <EmptyState
                  title="No Tickets Found"
                  description={
                    totalCount === 0
                      ? "There are currently no tickets in the system queue."
                      : "No tickets match your active filters or search criteria."
                  }
                />
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      {tickets.length > 0 && (
        <TablePagination
          rowsPerPageOptions={[5, 10, 25]}
          component="div"
          count={tickets.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
        />
      )}
    </TableContainer>
  );
};

export default TechnicianTicketTable;
