import React from 'react';
import { Chip } from '@mui/material';

const StatusBadge = ({ status, size = 'small', className, technicianStyle = false }) => {
  const getStatusStyles = (statusName) => {
    switch (statusName) {
      case 'Pending Review':
        return { bgcolor: '#FEF3C7', color: '#B45309' };
      case 'Assigned':
        return { bgcolor: '#FFEDD5', color: '#C2410C' };
      case 'In Progress':
        return { bgcolor: '#DBEAFE', color: '#1D4ED8' };
      case 'Resolved':
        return { bgcolor: '#D1FAE5', color: '#047857' };
      case 'Closed':
        return { bgcolor: '#F1F5F9', color: '#475569' };
      default:
        return { bgcolor: '#E2E8F0', color: '#334155' };
    }
  };

  const style = getStatusStyles(status);

  return (
    <Chip
      className={className}
      data-status={technicianStyle ? status : undefined}
      label={status}
      size={size}
      sx={{
        bgcolor: style.bgcolor,
        color: style.color,
        fontWeight: 600,
        borderRadius: '6px',
        fontSize: size === 'small' ? '0.75rem' : '0.85rem',
      }}
    />
  );
};

export default StatusBadge;
