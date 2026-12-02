import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Typography,
  Button,
  Badge,
  Popover,
  Divider
} from '@mui/material';
import { notificationService } from '../../services/notificationService';
import { formatDateTime } from '../../utils/formatDate';
import '../technician/TicketDetails.css';

const NotificationBell = ({ onOpenTicket, technicianPresentation = false }) => {
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [anchorEl, setAnchorEl] = useState(null);

  const open = Boolean(anchorEl);

  const fetchNotifications = useCallback(async () => {
    try {
      const data = await notificationService.getNotifications();
      setUnreadCount(data.unreadCount || 0);
      setNotifications(data.notifications || []);
    } catch (err) {
      // Silently ignore background errors (session expired is handled by fetch interceptor)
    }
  }, []);

  // Fetch on mount, and poll every 60 seconds
  useEffect(() => {
    fetchNotifications();

    const interval = setInterval(() => {
      fetchNotifications();
    }, 60000);

    return () => clearInterval(interval);
  }, [fetchNotifications]);

  // Open Popover and re-fetch notifications
  const handleOpen = (event) => {
    setAnchorEl(event.currentTarget);
    fetchNotifications();
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (err) {
      // Silently ignore background errors
    }
  };

  const handleItemClick = async (item) => {
    if (!item.is_read) {
      try {
        await notificationService.markRead(item.id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } catch (err) {
        // Silently ignore background errors
      }
    }

    handleClose();

    // The notification type "REMINDER" may have no ticket id (when several tickets are listed).
    // Clicking such an item only marks it as read and closes the popover.
    if (item.type === 'REMINDER' && !item.ticket_id) {
      return;
    }

    if (onOpenTicket && item.ticket_id) {
      onOpenTicket(item.ticket_id);
    }
  };

  return (
    <>
      <Badge
        badgeContent={unreadCount > 9 ? '9+' : unreadCount}
        color="error"
        invisible={unreadCount <= 0}
        sx={{
          '& .MuiBadge-badge': {
            fontSize: '0.7rem',
            height: 18,
            minWidth: 18,
            fontWeight: 700,
            px: 0.5
          }
        }}
      >
        <Button
          variant="text"
          onClick={handleOpen}
          sx={{
            color: 'text.primary',
            fontWeight: 600,
            textTransform: 'none',
            fontSize: '0.9rem',
            px: 1.5,
            py: 0.75,
            borderRadius: 2,
            '&:hover': {
              bgcolor: '#F1F5F9'
            }
          }}
        >
          Notifications
        </Button>
      </Badge>

      <Popover
        className={`helpdesk-notifications-panel${technicianPresentation ? ' technician-notifications' : ''}`}
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        PaperProps={{
          sx: {
            width: { xs: 'calc(100vw - 32px)', sm: 360 },
            maxWidth: 360,
            maxHeight: 420,
            display: 'flex',
            flexDirection: 'column',
            borderRadius: 2,
            border: '1px solid #E2E8F0',
            boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
            mt: 1,
            overflow: 'hidden'
          }
        }}
      >
        {/* Header with Title and Mark all as read button */}
        <Box
          className="notification-panel-header"
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            px: 2,
            py: 1.5,
            bgcolor: '#FFFFFF'
          }}
        >
          <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'text.primary' }}>
            Notifications
          </Typography>
          <Button
            variant="text"
            size="small"
            disabled={unreadCount <= 0}
            onClick={handleMarkAllRead}
            sx={{
              textTransform: 'none',
              fontWeight: 600,
              fontSize: '0.8rem',
              p: 0,
              minWidth: 'auto',
              '&.Mui-disabled': {
                color: 'text.disabled'
              }
            }}
          >
            Mark all as read
          </Button>
        </Box>

        <Divider />

        {/* Notification list with inner scroll */}
        <Box className="notification-list" sx={{ flex: 1, overflowY: 'auto' }}>
          {notifications.length === 0 ? (
            <Box sx={{ p: 4, textAlign: 'center' }}>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                No notifications.
              </Typography>
            </Box>
          ) : (
            notifications.map((item, index) => {
              const isUnread = !item.is_read;
              return (
                <Box
                  key={item.id || index}
                  className={`notification-list-item ${isUnread ? 'is-unread' : 'is-read'}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleItemClick(item)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      handleItemClick(item);
                    }
                  }}
                  sx={{
                    p: 1.5,
                    px: 2,
                    cursor: 'pointer',
                    bgcolor: isUnread ? '#F1F6F2' : '#FFFFFF',
                    borderBottom: '1px solid #E5E9E6',
                    transition: 'background-color 160ms ease'
                  }}
                >
                  <Box
                    className="notification-meta"
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 1,
                      mb: 0.5
                    }}
                  >
                    <Box className="notification-ticket-group">
                      <span className="notification-unread-indicator" aria-hidden="true" />
                      <Typography
                        className="notification-ticket-id"
                        variant="caption"
                        sx={{
                          fontWeight: 700,
                          color: 'primary.main',
                          fontSize: '0.8rem'
                        }}
                      >
                        {item.ticket_id ? `INC-2026-${item.ticket_id}` : ''}
                      </Typography>
                    </Box>
                    <Typography
                      className="notification-timestamp"
                      variant="caption"
                      sx={{
                        color: 'text.secondary',
                        fontSize: '0.72rem',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {formatDateTime(item.created_at)}
                    </Typography>
                  </Box>
                  <Typography
                    className="notification-message"
                    variant="body2"
                    sx={{
                      fontWeight: isUnread ? 600 : 400,
                      color: isUnread ? 'text.primary' : 'text.secondary',
                      overflowWrap: 'anywhere',
                      fontSize: '0.875rem',
                      lineHeight: 1.4
                    }}
                  >
                    {item.message}
                  </Typography>
                </Box>
              );
            })
          )}
        </Box>
      </Popover>
    </>
  );
};

export default NotificationBell;
