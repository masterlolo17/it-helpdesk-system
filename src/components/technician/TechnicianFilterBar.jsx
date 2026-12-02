import React from 'react';
import { Paper, Box, Tabs, Tab, Grid, MenuItem } from '@mui/material';
import Input from '../common/Input';
import { TICKET_CATEGORIES, TICKET_PRIORITIES, TICKET_STATUSES } from '../../constants/ticketOptions';
import { BASE_TECHNICIAN_TABS } from '../../constants/ticketTabs';

const TechnicianFilterBar = ({
  activeTab,
  onTabChange,
  searchQuery,
  onSearchChange,
  categoryFilter,
  onCategoryChange,
  priorityFilter,
  onPriorityChange,
  statusFilter,
  onStatusChange,
  tabs = BASE_TECHNICIAN_TABS
}) => {
  return (
    <Paper className="technician-filter-bar" sx={{ p: 2, mb: 3, borderRadius: '12px', border: '1px solid #E2E8F0' }}>
      {/* Navigation Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
        <Tabs
          value={activeTab}
          onChange={(e, val) => onTabChange(val)}
          indicatorColor="primary"
          textColor="primary"
          variant="scrollable"
          scrollButtons="auto"
          sx={{
            '& .MuiTab-root': {
              textTransform: 'none',
              fontWeight: 600,
              fontSize: '0.9rem',
              minWidth: 120,
              pb: 1.5
            }
          }}
        >
          {tabs.map((tab) => (
            <Tab key={tab.value} label={tab.label} value={tab.value} />
          ))}
        </Tabs>
      </Box>

      {/* Filter Inputs Grid */}
      <Grid container spacing={2} alignItems="center">
        <Grid item xs={12} md={4}>
          <Input
            id="tech-ticket-search"
            size="small"
            placeholder="Search by ID, Subject, or Requester..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </Grid>

        <Grid item xs={12} sm={4} md={2.6}>
          <Input
            id="tech-category-filter"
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

        <Grid item xs={12} sm={4} md={2.7}>
          <Input
            id="tech-priority-filter"
            select
            size="small"
            label="Priority"
            value={priorityFilter}
            onChange={(e) => onPriorityChange(e.target.value)}
          >
            <MenuItem value="All">All Priorities</MenuItem>
            <MenuItem value="Needs triage">Needs triage</MenuItem>
            {TICKET_PRIORITIES.map((prio) => (
              <MenuItem key={prio} value={prio}>
                {prio}
              </MenuItem>
            ))}
          </Input>
        </Grid>

        <Grid item xs={12} sm={4} md={2.7}>
          <Input
            id="tech-status-filter"
            select
            size="small"
            label="Status"
            value={statusFilter}
            onChange={(e) => onStatusChange(e.target.value)}
          >
            <MenuItem value="All">All Statuses</MenuItem>
            {TICKET_STATUSES.map((st) => (
              <MenuItem key={st} value={st}>
                {st}
              </MenuItem>
            ))}
          </Input>
        </Grid>
      </Grid>
    </Paper>
  );
};

export default TechnicianFilterBar;
