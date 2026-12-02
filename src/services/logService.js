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

export const logService = {
  /**
   * Fetch paginated audit logs from real backend API (Admin only)
   * GET /api/logs?page=1&pageSize=20&search=text&group=tickets
   * @param {{ page?: number, pageSize?: number, search?: string, group?: string }} params
   * @returns {Promise<{ total: number, page: number, pageSize: number, logs: Array }>}
   */
  async getLogs({ page = 1, pageSize = 20, search = '', group } = {}) {
    const params = new URLSearchParams();
    if (page) params.append('page', page);
    if (pageSize) params.append('pageSize', pageSize);
    if (search && search.trim()) params.append('search', search.trim());
    if (group && group.trim()) params.append('group', group.trim());

    const url = `${API_BASE_URL}/logs?${params.toString()}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: getAuthHeaders()
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to fetch audit logs.');
    }

    return data;
  }
};
