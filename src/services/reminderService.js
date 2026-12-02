import { api, API_BASE_URL } from './api';

function getAuthHeaders() {
  const token = api.getToken();
  if (!token) {
    throw new Error('Authentication token is missing. Please log in again.');
  }
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json'
  };
}

export const reminderService = {
  /**
   * Fetch overdue unassigned tickets (Admin only)
   * GET /api/reminders/overdue
   * @returns {Promise<{
   *   afterHours: number,
   *   cooldownMinutes: number,
   *   tickets: Array<{
   *     id: number,
   *     subject: string,
   *     priority: string,
   *     createdAt: string,
   *     waitingMinutes: number,
   *     lastRemindedAt: string|null,
   *     remindedMinutesAgo: number|null,
   *     canRemind: boolean
   *   }>
   * }>}
   */
  async getOverdue() {
    const response = await fetch(`${API_BASE_URL}/reminders/overdue`, {
      method: 'GET',
      headers: getAuthHeaders()
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to fetch overdue reminders.');
    }

    return data;
  },

  /**
   * Send a reminder to all active technicians about selected tickets (Admin only)
   * POST /api/reminders/send
   * @param {number[]} ticketIds
   * @returns {Promise<{
   *   message: string,
   *   reminded: number,
   *   skipped: number,
   *   technicians: number
   * }>}
   */
  async sendReminder(ticketIds) {
    const response = await fetch(`${API_BASE_URL}/reminders/send`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ ticketIds })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to send reminder.');
    }

    return data;
  }
};

export default reminderService;

