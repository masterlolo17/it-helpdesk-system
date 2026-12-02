import React from 'react';
import { Box, Card, CardContent, Typography } from '@mui/material';

const StatCards = ({ counts, activeFilter, onFilterChange }) => {
  const cardsData = [
    {
      title: 'Pending Review',
      count: counts.pending,
      filterValue: 'Pending Review',
    },
    {
      title: 'In Progress',
      count: counts.inProgress,
      filterValue: 'In Progress',
    },
    {
      title: 'Resolved / Closed',
      count: counts.resolved,
      filterValue: 'Resolved',
    }
  ];

  return (
    <Box className="end-user-stat-grid">
      {cardsData.map((card) => {
        const isActive = activeFilter === card.filterValue;
        return (
          <Card
              key={card.title}
              component="button"
              type="button"
              aria-pressed={isActive}
              onClick={() => onFilterChange(isActive ? 'All' : card.filterValue)}
              className={`end-user-stat-card${isActive ? ' is-active' : ''}`}
            >
              <CardContent className="end-user-stat-card-content">
                <Typography
                  className="end-user-stat-label"
                  variant="caption"
                  color="text.secondary"
                >
                  {card.title}
                </Typography>
                <Typography className="end-user-stat-value" variant="h4">
                  {card.count}
                </Typography>
              </CardContent>
            </Card>
        );
      })}
    </Box>
  );
};

export default StatCards;
