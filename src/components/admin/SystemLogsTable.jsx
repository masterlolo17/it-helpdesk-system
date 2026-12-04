import React from 'react';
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
  Box,
  Alert,
  MenuItem
} from '@mui/material';
import Button from '../common/Button';
import Input from '../common/Input';
import EmptyState from '../common/EmptyState';
import LoadingState from '../common/LoadingState';
import { formatDateTime } from '../../utils/formatDate';
import { getActionLabel, isSecurityWarning, LOG_GROUP_OPTIONS } from '../../constants/logActions';

const ROLE_CHIP = {
  admin: { label: 'Admin', bgcolor: '#EDE9FE', color: '#5B21B6' },
  technician: { label: 'Technician', bgcolor: '#DBEAFE', color: '#1D4ED8' },
  end_user: { label: 'End User', bgcolor: '#F1F5F9', color: '#475569' }
};

const SystemLogsTable = ({
  logs = [],
  total = 0,
  page = 0,
  pageSize = 20,
  onPageChange,
  onRowsPerPageChange,
  searchValue = '',
  onSearchChange,
  groupValue = '',
  onGroupChange,
  onRefresh,
  loading = false,
  error = '',
  isPreview = false
}) => {
  return (
    <Box>
      {/* Controls: Search box, Type dropdown, and Refresh text button (omitted in Overview preview) */}
      {!isPreview && (
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            mb: 2.5,
            gap: 2,
            flexWrap: 'wrap'
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap', flex: 1 }}>
            <Input
              id="system-logs-search"
              name="search"
              placeholder="Search by username, action, details, or IP..."
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              size="small"
              sx={{ maxWidth: 360, minWidth: 240 }}
            />
            <Input
              id="system-logs-group-filter"
              select
              size="small"
              label="Type"
              value={groupValue}
              onChange={(e) => onGroupChange && onGroupChange(e.target.value)}
              sx={{ minWidth: 220 }}
            >
              {LOG_GROUP_OPTIONS.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>
                  {opt.label}
                </MenuItem>
              ))}
            </Input>
          </Box>
          <Button
            variant="outlined"
            color="inherit"
            size="medium"
            onClick={onRefresh}
            disabled={loading}
            sx={{ borderColor: '#CBD5E1', color: 'text.primary', px: 2.5 }}
          >
            Refresh
          </Button>
        </Box>
      )}

      {/* Backend Error Display */}
      {!isPreview && error && (
        <Alert severity="error" sx={{ mb: 2.5, borderRadius: '8px' }}>
          {error}
        </Alert>
      )}

      {/* Table & Loading/Empty states */}
      <TableContainer
        component={Paper}
        sx={{ borderRadius: '12px', border: '1px solid #E2E8F0', overflowX: 'auto' }}
      >
        {loading ? (
          <Box sx={{ py: 6 }}>
            <LoadingState message="Loading audit trail logs..." minHeight={180} />
          </Box>
        ) : (
          <Table sx={{ minWidth: 860 }}>
            <TableHead sx={{ bgcolor: '#F8FAFC' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 600, color: 'text.secondary', width: 190 }}>Time</TableCell>
                <TableCell sx={{ fontWeight: 600, color: 'text.secondary', width: 170 }}>User</TableCell>
                <TableCell sx={{ fontWeight: 600, color: 'text.secondary', width: 230 }}>Action</TableCell>
                <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>Details</TableCell>
                <TableCell sx={{ fontWeight: 600, color: 'text.secondary', width: 140 }}>IP Address</TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {logs.length > 0 ? (
                logs.map((log) => {
                  const roleStyle = log.role ? ROLE_CHIP[log.role] || ROLE_CHIP.end_user : null;
                  const isWarning = isSecurityWarning(log.action);

                  return (
                    <TableRow key={log.id} hover sx={{ '&:last-child td': { border: 0 } }}>
                      {/* Time: browser's local time */}
                      <TableCell sx={{ fontSize: '0.82rem', color: 'text.secondary', whiteSpace: 'nowrap' }}>
                        {formatDateTime(log.created_at)}
                      </TableCell>

                      {/* User: username + role chip, or '-' if empty */}
                      <TableCell>
                        {!log.username && !log.role ? (
                          <Typography variant="body2" color="text.secondary">
                            —
                          </Typography>
                        ) : (
                          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 0.5 }}>
                            <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                              {log.username || '—'}
                            </Typography>
                            {roleStyle && (
                              <Chip
                                label={roleStyle.label}
                                size="small"
                                sx={{
                                  bgcolor: roleStyle.bgcolor,
                                  color: roleStyle.color,
                                  fontWeight: 600,
                                  borderRadius: '4px',
                                  fontSize: '0.7rem',
                                  height: 18
                                }}
                              />
                            )}
                          </Box>
                        )}
                      </TableCell>

                      {/* Action: readable label + raw code under it + red security warning chip */}
                      <TableCell>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.3 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                            <Typography
                              variant="body2"
                              sx={{
                                fontWeight: 600,
                                color: isWarning ? '#B91C1C' : 'text.primary'
                              }}
                            >
                              {getActionLabel(log.action)}
                            </Typography>
                            {isWarning && (
                              <Chip
                                label="Security"
                                size="small"
                                sx={{
                                  bgcolor: '#FEE2E2',
                                  color: '#B91C1C',
                                  fontWeight: 700,
                                  fontSize: '0.68rem',
                                  height: 18,
                                  borderRadius: '4px'
                                }}
                              />
                            )}
                          </Box>
                          <Typography
                            variant="caption"
                            sx={{
                              color: 'text.secondary',
                              fontSize: '0.72rem',
                              fontFamily: 'monospace'
                            }}
                          >
                            {log.action}
                          </Typography>
                        </Box>
                      </TableCell>

                      {/* Details */}
                      <TableCell>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{ maxWidth: 400, wordBreak: 'break-word' }}
                        >
                          {log.details || '—'}
                        </Typography>
                      </TableCell>

                      {/* IP Address: monospace */}
                      <TableCell>
                        <Typography
                          variant="body2"
                          sx={{
                            fontFamily: 'monospace',
                            color: 'text.secondary',
                            fontSize: '0.82rem'
                          }}
                        >
                          {log.ip_address || '—'}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 5 }}>
                    <EmptyState
                      title="No log entries found."
                      description={
                        searchValue
                          ? 'No audit log entries match your search query.'
                          : 'No audit log entries have been recorded yet.'
                      }
                    />
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}

        {/* Pagination */}
        {!isPreview && !loading && total > 0 && onPageChange && (
          <TablePagination
            rowsPerPageOptions={[10, 20, 50]}
            component="div"
            count={total}
            rowsPerPage={pageSize}
            page={page}
            onPageChange={(e, newPage) => onPageChange(newPage)}
            onRowsPerPageChange={(e) => onRowsPerPageChange(parseInt(e.target.value, 10))}
          />
        )}
      </TableContainer>
    </Box>
  );
};

export default SystemLogsTable;
