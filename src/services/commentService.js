import { api, API_BASE_URL } from './api';

/**
 * Normalise a raw comment object from the backend into the shape
 * expected by the drawer components:
 *   { id, ticket_id, sender_name, role, text, created_at, is_internal }
 *
 * The backend returns:
 *   { id, message, is_internal (0|1), created_at, author_name, author_role }
 */
function normalise(c) {
  return {
    id: c.id,
    sender_name: c.author_name,
    role: c.author_role,
    text: c.message,
    created_at: c.created_at,
    is_internal: Boolean(c.is_internal)
  };
}

function authHeaders() {
  const token = api.getToken();
  if (!token) throw new Error('Authentication token is missing. Please log in again.');
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json'
  };
}

export const commentService = {
  /**
   * Fetch all visible comments for a ticket (oldest first).
   * End Users receive only public comments; staff receive both.
   *
   * GET /api/comments/:ticketId
   * @param {number|string} ticketId
   * @returns {Promise<Array>} Normalised comment objects
   */
  async getComments(ticketId) {
    const res = await fetch(`${API_BASE_URL}/comments/${ticketId}`, {
      method: 'GET',
      headers: authHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to fetch comments.');
    return data.map(normalise);
  },

  /**
   * Post a new comment on a ticket.
   *
   * POST /api/comments/:ticketId
   * @param {number|string} ticketId
   * @param {string}  message
   * @param {boolean} isInternal  true for internal notes, false for public
   * @returns {Promise<{commentId: number}>}
   */
  async postComment(ticketId, message, isInternal = false) {
    const res = await fetch(`${API_BASE_URL}/comments/${ticketId}`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ message, isInternal })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to post comment.');
    return data; // { message: "Comment posted.", commentId }
  }
};
