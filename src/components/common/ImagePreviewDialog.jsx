import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  CircularProgress
} from '@mui/material';
import Button from './Button';
import { attachmentService } from '../../services/attachmentService';

const ImagePreviewDialog = ({ open, attachment, onClose }) => {
  const [imageUrl, setImageUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !attachment?.id) {
      if (imageUrl) {
        window.URL.revokeObjectURL(imageUrl);
        setImageUrl(null);
      }
      setError('');
      setLoading(false);
      return;
    }

    let currentUrl = null;
    let active = true;

    const loadPreview = async () => {
      setLoading(true);
      setError('');
      try {
        const url = await attachmentService.previewAttachment(attachment.id);
        if (!active) {
          window.URL.revokeObjectURL(url);
          return;
        }
        currentUrl = url;
        setImageUrl(url);
      } catch (err) {
        if (active) {
          setError(err.message || 'Failed to load preview.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadPreview();

    return () => {
      active = false;
      if (currentUrl) {
        window.URL.revokeObjectURL(currentUrl);
      }
    };
  }, [open, attachment?.id]);

  const handleClose = () => {
    if (imageUrl) {
      window.URL.revokeObjectURL(imageUrl);
      setImageUrl(null);
    }
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: '12px',
          overflow: 'hidden'
        }
      }}
    >
      <DialogTitle
        sx={{
          m: 0,
          p: 2,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}
      >
        <Typography
          variant="h6"
          component="span"
          sx={{
            fontWeight: 700,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap'
          }}
        >
          {attachment?.original_name || 'Image Preview'}
        </Typography>
      </DialogTitle>

      <DialogContent
        dividers
        sx={{
          p: 2,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: 200,
          bgcolor: '#0F172A'
        }}
      >
        {loading ? (
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 1.5,
              py: 4
            }}
          >
            <CircularProgress color="primary" />
            <Typography variant="body2" sx={{ color: '#94A3B8' }}>
              Loading image preview...
            </Typography>
          </Box>
        ) : error ? (
          <Typography variant="body2" color="error" sx={{ py: 4 }}>
            {error}
          </Typography>
        ) : imageUrl ? (
          <Box
            component="img"
            src={imageUrl}
            alt={attachment?.original_name || 'Preview'}
            sx={{
              maxWidth: '100%',
              maxHeight: '70vh',
              objectFit: 'contain',
              display: 'block',
              borderRadius: '4px'
            }}
          />
        ) : null}
      </DialogContent>

      <DialogActions sx={{ p: 1.5, px: 2 }}>
        <Button variant="outlined" onClick={handleClose}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ImagePreviewDialog;

