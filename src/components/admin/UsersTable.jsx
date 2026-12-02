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
  TablePagination,
  Chip,
  Box
} from '@mui/material';
import Button from '../common/Button';
import EmptyState from '../common/EmptyState';

const ROLE_LABEL = {
  admin: { label: 'Admin', bgcolor: '#EDE9FE', color: '#5B21B6' },
  technician: { label: 'Technician', bgcolor: '#DBEAFE', color: '#1D4ED8' },
  end_user: { label: 'End User', bgcolor: '#F1F5F9', color: '#475569' }
};

const UsersTable = ({
  users,
  currentUserId,
  onEdit,
  onResetPassword,
  onToggleStatus
}) => {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const paginatedUsers = users.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  return (
    <TableContainer component={Paper} sx={{ borderRadius: '12px', border: '1px solid #E2E8F0', overflowX: 'auto' }}>
      <Table sx={{ minWidth: 920 }}>
        <TableHead sx={{ bgcolor: '#F8FAFC' }}>
          <TableRow>
            <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>Full Name</TableCell>
            <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>Username</TableCell>
            <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>Employee ID</TableCell>
            <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>Email</TableCell>
            <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>Role</TableCell>
            <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>Status</TableCell>
            <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>Created Date</TableCell>
            <TableCell align="right" sx={{ fontWeight: 600, color: 'text.secondary' }}>Actions</TableCell>
          </TableRow>
        </TableHead>

        <TableBody>
          {paginatedUsers.length > 0 ? (
            paginatedUsers.map((u) => {
              const roleStyle = ROLE_LABEL[u.role] || ROLE_LABEL.end_user;
              const isActive = Boolean(u.is_active);
              const isSelf = currentUserId != null && String(u.id) === String(currentUserId);

              return (
                <TableRow key={u.id} hover sx={{ '&:last-child td': { border: 0 } }}>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                      {u.full_name}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" color="text.secondary" sx={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>
                      {u.username}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" color="text.secondary">
                      {u.employee_id}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    {u.email ? (
                      <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
                        {u.email}
                      </Typography>
                    ) : (
                      <Typography
                        variant="body2"
                        color="text.disabled"
                        sx={{ fontStyle: 'italic' }}
                        title="This user will not receive email notifications"
                      >
                        No email
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={roleStyle.label}
                      size="small"
                      sx={{
                        bgcolor: roleStyle.bgcolor,
                        color: roleStyle.color,
                        fontWeight: 700,
                        borderRadius: '6px',
                        fontSize: '0.75rem'
                      }}
                    />
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={isActive ? 'Active' : 'Inactive'}
                      size="small"
                      sx={{
                        bgcolor: isActive ? '#D1FAE5' : '#FEE2E2',
                        color: isActive ? '#047857' : '#B91C1C',
                        fontWeight: 600,
                        borderRadius: '6px',
                        fontSize: '0.75rem'
                      }}
                    />
                  </TableCell>
                  <TableCell sx={{ fontSize: '0.82rem', color: 'text.secondary' }}>
                    {u.created_at ? u.created_at.substring(0, 10) : '—'}
                  </TableCell>
                  <TableCell align="right">
                    <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end', flexWrap: 'nowrap' }}>
                      <Button
                        size="small"
                        variant="text"
                        onClick={() => onEdit(u)}
                        sx={{ px: 1, minWidth: 'auto', fontWeight: 600, color: '#7C3AED' }}
                      >
                        Edit
                      </Button>
                      {!isSelf && (
                        <>
                          <Button
                            size="small"
                            variant="text"
                            onClick={() => onResetPassword(u)}
                            sx={{ px: 1, minWidth: 'auto', fontWeight: 600, color: '#2563EB' }}
                          >
                            Reset Password
                          </Button>
                          <Button
                            size="small"
                            variant="text"
                            color={isActive ? 'error' : 'success'}
                            onClick={() => onToggleStatus(u)}
                            sx={{
                              px: 1,
                              minWidth: 'auto',
                              fontWeight: 600,
                              color: isActive ? '#DC2626' : '#16A34A'
                            }}
                          >
                            {isActive ? 'Deactivate' : 'Reactivate'}
                          </Button>
                        </>
                      )}
                    </Box>
                  </TableCell>
                </TableRow>
              );
            })
          ) : (
            <TableRow>
              <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                <EmptyState
                  title="No Users Found"
                  description="No accounts have been created yet. Use the Create New User button to add accounts."
                />
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      {users.length > 0 && (
        <TablePagination
          rowsPerPageOptions={[10, 25, 50]}
          component="div"
          count={users.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={(e, newPage) => setPage(newPage)}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
        />
      )}
    </TableContainer>
  );
};

export default UsersTable;
