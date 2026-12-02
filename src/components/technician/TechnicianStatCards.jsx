import React from 'react';
import { Grid, Card, CardContent, Typography } from '@mui/material';

const TechnicianStatCards = ({ counts, activeTab, onTabSelect }) => {
  const cardsData = [
    {
      title: 'Unassigned Tickets',
      count: counts.unassigned,
      tabValue: 'Unassigned',
      activeColor: '#28604D'
    },
    {
      title: 'Assigned to Me',
      count: counts.assignedToMe,
      tabValue: 'Assigned to Me',
      activeColor: '#28604D'
    },
    {
      title: 'In Progress',
      count: counts.inProgress,
      tabValue: 'Open',
      activeColor: '#28604D'
    },
    {
      title: 'Resolved Today',
      count: counts.resolvedToday,
      tabValue: 'Resolved',
      activeColor: '#28604D'
    }
  ];

  return (
    <Grid container spacing={2} sx={{ mb: 3 }}>
      {cardsData.map((card) => {
        const isActive = activeTab === card.tabValue;
        return (
          <Grid item xs={12} sm={6} md={3} key={card.title}>
            <Card
              component="button"
              type="button"
              aria-pressed={isActive}
              onClick={() => onTabSelect(isActive ? 'Open' : card.tabValue)}
              sx={{
                appearance: 'none',
                width: '100%',
                minHeight: 112,
                textAlign: 'left',
                font: 'inherit',
                cursor: 'pointer',
                bgcolor: isActive ? '#F1F6F2' : '#FFFFFF',
                borderColor: isActive ? card.activeColor : '#DCE3DD',
                borderRadius: '8px',
                boxShadow: 'none',
                transition: 'background-color 180ms ease, border-color 180ms ease',
                '&:hover': {
                  bgcolor: '#F1F6F2',
                  borderColor: '#91B5A3',
                  boxShadow: 'none'
                },
                '&:focus-visible': {
                  outline: '2px solid #28604D',
                  outlineOffset: 2
                }
              }}
            >
              <CardContent sx={{ p: 3, '&:last-child': { pb: 3 } }}>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{
                    fontWeight: 500,
                    display: 'block',
                    mb: 1,
                    fontSize: 14,
                    lineHeight: 1.35
                  }}
                >
                  {card.title}
                </Typography>
                <Typography variant="h4" sx={{ fontWeight: 700, color: '#182620', fontSize: 36, lineHeight: 1.15, fontVariantNumeric: 'tabular-nums' }}>
                  {card.count}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        );
      })}
    </Grid>
  );
};

export default TechnicianStatCards;
