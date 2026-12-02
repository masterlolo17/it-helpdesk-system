import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Typography,
  Box,
  Button as MuiButton
} from '@mui/material';

const Modal = ({
  open,
  onClose,
  title,
  subtitle,
  children,
  actions,
  maxWidth = 'sm',
  fullWidth = true,
  className
}) => {
  return (
    <Dialog
      className={className}
      open={open}
      onClose={onClose}
      maxWidth={maxWidth}
      fullWidth={fullWidth}
      PaperProps={{
        sx: {
          borderRadius: '16px',
          p: 1,
          mx: { xs: 1, sm: 2 },
          maxWidth: { xs: 'calc(100vw - 16px)', sm: undefined },
          maxHeight: '90vh',
          overflowY: 'auto'
        }
      }}
    >
      {title && (
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 1 }}>
          <Box>
            <Typography variant="h6" component="span" sx={{ fontWeight: 700 }}>
              {title}
            </Typography>
            {subtitle && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {subtitle}
              </Typography>
            )}
          </Box>
          {onClose && (
            <MuiButton
              onClick={onClose}
              size="small"
              sx={{ color: 'text.secondary', fontWeight: 600, minWidth: 'auto', px: 1 }}
            >
              Close
            </MuiButton>
          )}
        </DialogTitle>
      )}

      <DialogContent dividers sx={{ py: 3 }}>
        {children}
      </DialogContent>

      {actions && (
        <DialogActions sx={{ p: 2 }}>
          {actions}
        </DialogActions>
      )}
    </Dialog>
  );
};

export default Modal;
