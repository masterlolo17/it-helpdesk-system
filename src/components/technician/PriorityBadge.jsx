import React from 'react';
import { Chip } from '@mui/material';

const PriorityBadge = ({ priority, size = 'small', className, technicianStyle = false }) => {
  const priorityName = priority || 'Needs triage';
  if (!priority || priority === 'None' || priority === 'Not set' || priority === '-' || priority === 'Needs triage') {
    return (
      <Chip
        className={className}
        data-priority={technicianStyle ? 'Needs triage' : undefined}
        label="Needs triage"
        size={size}
        sx={{
          bgcolor: '#F3E8FF',
          color: '#7E22CE',
          border: '1px solid #D8B4FE',
          fontWeight: 700,
          borderRadius: '6px',
          fontSize: size === 'small' ? '0.72rem' : '0.82rem',
          textTransform: 'none',
          letterSpacing: '0.02em'
        }}
      />
    );
  }

  const getPriorityStyles = (p) => {
    switch (p) {
      case 'Critical':
        return { bgcolor: '#FEE2E2', color: '#B91C1C', border: '1px solid #FCA5A5' };
      case 'High':
        return { bgcolor: '#FFEDD5', color: '#C2410C', border: '1px solid #FDBA74' };
      case 'Medium':
        return { bgcolor: '#FEF3C7', color: '#B45309', border: '1px solid #FDE68A' };
      case 'Low':
      default:
        return { bgcolor: '#F1F5F9', color: '#475569', border: '1px solid #E2E8F0' };
    }
  };

  const style = getPriorityStyles(priority);

  return (
    <Chip
      className={className}
      data-priority={technicianStyle ? priorityName : undefined}
      label={priority}
      size={size}
      sx={{
        bgcolor: style.bgcolor,
        color: style.color,
        border: style.border,
        fontWeight: 700,
        borderRadius: '6px',
        fontSize: size === 'small' ? '0.72rem' : '0.82rem',
        textTransform: 'uppercase',
        letterSpacing: '0.04em'
      }}
    />
  );
};

export default PriorityBadge;
