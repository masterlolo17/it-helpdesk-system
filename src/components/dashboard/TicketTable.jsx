import React, { useState } from 'react';
import {
  TableContainer,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Paper,
  Typography,
  TablePagination
} from '@mui/material';
import StatusBadge from '../common/StatusBadge';
import Button from '../common/Button';
import EmptyState from '../common/EmptyState';

const TicketTable = ({ tickets, onSelectTicket, onOpenSubmit, totalCount }) => {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const paginatedTickets = tickets.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  return (
    <TableContainer className="end-user-ticket-table" component={Paper} sx={{ borderRadius: '12px', border: '1px solid #E2E8F0', overflowX: 'auto' }}>
      <Table sx={{ minWidth: 900 }}>
        <TableHead sx={{ bgcolor: '#F8FAFC' }}>
          <TableRow>
            <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>Ticket ID</TableCell>
            <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>Subject</TableCell>
            <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>Category</TableCell>
            <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>Status</TableCell>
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
                <TableCell sx={{ maxWidth: 320 }}>
                  <Typography variant="body2" sx={{ fontWeight: 500, color: 'text.primary' }} noWrap>
                    {ticket.subject}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2" color="text.secondary">
                    {ticket.category}
                  </Typography>
                </TableCell>
                <TableCell>
                  <StatusBadge status={ticket.status} technicianStyle />
                </TableCell>
                <TableCell sx={{ fontSize: '0.85rem', color: 'text.secondary' }}>
                  {ticket.created_at || ticket.dateSubmitted}
                </TableCell>
                <TableCell align="right">
                  <Button
                    className="end-user-view-action"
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
              <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                <EmptyState
                  title="No Tickets Found"
                  description={
                    totalCount === 0
                      ? "You haven't submitted any IT support tickets yet."
                      : "No tickets match your current filter or search criteria."
                  }
                  actionLabel="+ Submit New Ticket"
                  onAction={onOpenSubmit}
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

export default TicketTable;
