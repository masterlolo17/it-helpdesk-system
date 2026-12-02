import React from 'react';
import { Paper, Grid, MenuItem, FormControlLabel, Checkbox, Typography } from '@mui/material';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import Input from '../common/Input';
import { TICKET_CATEGORIES } from '../../constants/ticketOptions';

const TicketFilterBar = ({
  searchQuery,
  onSearchChange,
  categoryFilter,
  onCategoryChange,
  statusFilter,
  onStatusChange,
  showClosed = false,
  onShowClosedChange
}) => {
  return (
    <Paper className="end-user-filter-bar" sx={{ p: 2, mb: 3, borderRadius: '12px', border: '1px solid #E2E8F0' }}>
      <Grid container spacing={2} alignItems="center">
        <Grid item xs={12} md={4.5}>
          <Input
            className="end-user-search"
            id="ticket-search"
            size="small"
            placeholder="Search by Ticket ID or Subject..."
            startAdornment={<SearchOutlinedIcon aria-hidden="true" fontSize="small" />}
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </Grid>

        <Grid item xs={12} sm={4} md={2.5}>
          <Input
            id="category-filter"
            select
            size="small"
            label="Category"
            value={categoryFilter}
            onChange={(e) => onCategoryChange(e.target.value)}
          >
            <MenuItem value="All">All Categories</MenuItem>
            {TICKET_CATEGORIES.map((cat) => (
              <MenuItem key={cat} value={cat}>
                {cat}
              </MenuItem>
            ))}
          </Input>
        </Grid>

        <Grid item xs={12} sm={4} md={2.5}>
          <Input
            id="status-filter"
            select
            size="small"
            label="Status"
            value={statusFilter}
            onChange={(e) => onStatusChange(e.target.value)}
          >
            <MenuItem value="All">All Statuses</MenuItem>
            <MenuItem value="Pending Review">Pending Review</MenuItem>
            <MenuItem value="Assigned">Assigned</MenuItem>
            <MenuItem value="In Progress">In Progress</MenuItem>
            <MenuItem value="Resolved">Resolved</MenuItem>
            <MenuItem value="Closed">Closed</MenuItem>
          </Input>
        </Grid>

        <Grid item xs={12} sm={4} md={2.5}>
          <FormControlLabel
            control={
              <Checkbox
                id="show-closed-tickets"
                checked={showClosed}
                onChange={(e) => onShowClosedChange && onShowClosedChange(e.target.checked)}
                size="small"
                color="primary"
              />
            }
            label={
              <Typography variant="body2" sx={{ fontWeight: 500, color: 'text.secondary' }}>
                Show closed tickets
              </Typography>
            }
            sx={{ m: 0 }}
          />
        </Grid>
      </Grid>
    </Paper>
  );
};

export default TicketFilterBar;
