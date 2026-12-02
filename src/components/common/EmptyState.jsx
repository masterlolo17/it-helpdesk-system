import React from 'react';
import { Box, Typography } from '@mui/material';
import Button from './Button';

const EmptyState = ({
  title = 'No Data Found',
  description = 'There are no items matching your criteria.',
  actionLabel,
  onAction
}) => {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        py: 6,
        px: 2,
        textAlign: 'center'
      }}
    >
      <Typography variant="h6" color="text.primary" sx={{ fontWeight: 600, mb: 1 }}>
        {title}
      </Typography>

      <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 380, mb: actionLabel ? 2.5 : 0 }}>
        {description}
      </Typography>

      {actionLabel && onAction && (
        <Button
          variant="contained"
          color="primary"
          onClick={onAction}
        >
          {actionLabel}
        </Button>
      )}
    </Box>
  );
};

export default EmptyState;
