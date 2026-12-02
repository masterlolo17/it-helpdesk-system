import { api, API_BASE_URL } from './api';

function authHeaders() {
  const token = api.getToken();
  if (!token) throw new Error('Authentication token is missing. Please log in again.');
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json'
  };
}

export const notificationService = {
  /**
   * Fetch notifications for currently logged in user (max 30, newest first).
   * GET /api/notifications
   * @returns {Promise<{ unreadCount: number, notifications: Array }>}
   */
  async getNotifications() {
    const res = await fetch(`${API_BASE_URL}/notifications`, {
      method: 'GET',
      headers: authHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to fetch notifications.');
    return {
      unreadCount: Number(data.unreadCount) || 0,
      notifications: (data.notifications || []).map((n) => ({
        ...n,
        is_read: Boolean(n.is_read)
      }))
    };
  },

  /**
   * Mark a single notification as read.
   * PATCH /api/notifications/:id/read
   * @param {number|string} id
   * @returns {Promise<Object>}
   */
  async markRead(id) {
    const res = await fetch(`${API_BASE_URL}/notifications/${id}/read`, {
      method: 'PATCH',
      headers: authHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to mark notification as read.');
    return data;
  },

  /**
   * Mark all notifications for the current user as read.
   * PATCH /api/notifications/read-all
   * @returns {Promise<Object>}
   */
  async markAllRead() {
    const res = await fetch(`${API_BASE_URL}/notifications/read-all`, {
      method: 'PATCH',
      headers: authHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to mark all notifications as read.');
    return data;
  }
};
