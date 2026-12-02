import React from 'react';
import { Grid, Card, CardContent, Typography } from '@mui/material';

const AdminStatCards = ({ stats }) => {
  const cardsData = [
    {
      title: 'Total Users',
      count: stats.totalUsers ?? 0
    },
    {
      title: 'Total Technicians',
      count: stats.totalTechnicians ?? 0
    },
    {
      title: 'Open Tickets',
      count: stats.openTickets ?? 0
    },
    {
      title: 'Resolved / Closed',
      count: stats.closedTickets ?? 0
    }
  ];

  return (
    <Grid container spacing={2.25} sx={{ mb: 4 }}>
      {cardsData.map((card) => (
        <Grid item xs={12} sm={6} md={3} key={card.title}>
          <Card
            sx={{
              minHeight: 120,
              borderRadius: '10px',
              border: '1px solid #DCE3DD',
              boxShadow: 'none',
              cursor: 'default',
              transition: 'background-color 180ms ease, border-color 180ms ease',
              '&:hover': { bgcolor: '#F1F6F2', borderColor: '#91B5A3', boxShadow: 'none' }
            }}
          >
            <CardContent sx={{ p: 3, '&:last-child': { pb: 3 } }}>
              <Typography
                variant="caption"
                sx={{
                  fontWeight: 500,
                  display: 'block',
                  mb: 1,
                  fontSize: 14,
                  lineHeight: 1.35,
                  color: '#64716A'
                }}
              >
                {card.title}
              </Typography>
              <Typography
                variant="h4"
                sx={{ fontWeight: 700, color: '#182620', fontSize: 36, lineHeight: 1.15, fontVariantNumeric: 'tabular-nums' }}
              >
                {card.count}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  );
};

export default AdminStatCards;
