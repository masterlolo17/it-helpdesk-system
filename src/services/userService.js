import { api, API_BASE_URL } from './api';

function getAuthHeaders() {
  const token = api.getToken();
  if (!token) {
    throw new Error('Authentication token is missing. Please log in again.');
  }
  return {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  };
}

export const userService = {
  /**
   * Fetch all user records from real backend API (Admin only)
   * GET /api/users
   * @returns {Promise<Array>}
   */
  async getAllUsers() {
    const response = await fetch(`${API_BASE_URL}/users`, {
      method: 'GET',
      headers: getAuthHeaders()
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to fetch users.');
    }

    return data.map((u) => ({
      ...u,
      email: u.email || null,
      is_active: Boolean(u.is_active),
      must_change_password: Boolean(u.must_change_password)
    }));
  },

  /**
   * Fetch list of technicians (Technician + Admin accessible)
   * GET /api/users/technicians
   * @returns {Promise<Array<{id: number, full_name: string}>>}
   */
  async getTechnicians() {
    const response = await fetch(`${API_BASE_URL}/users/technicians`, {
      method: 'GET',
      headers: getAuthHeaders()
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to fetch technicians list.');
    }

    return data;
  },

  /**
   * Create a new user account via real backend API (Admin only)
   * POST /api/users
   * @param {{full_name: string, username: string, employee_id: string, email: string, temporary_password: string, role: string}} userData 
   * @returns {Promise<Object>}
   */
  async createUser(userData) {
    const payload = {
      full_name: userData.full_name?.trim(),
      username: userData.username?.trim(),
      employee_id: userData.employee_id?.trim(),
      email: userData.email?.trim(),
      temporary_password: userData.temporary_password || userData.temp_password,
      role: userData.role
    };

    const response = await fetch(`${API_BASE_URL}/users`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to create user account.');
    }

    return data;
  },

  /**
   * Update an existing user's full_name, employee_id, and/or role (Admin only)
   * PATCH /api/users/:id
   * @param {number|string} id
   * @param {{full_name?: string, employee_id?: string, email?: string, role?: string}} payload
   * @returns {Promise<{message: string, releasedTickets: number}>}
   */
  async updateUser(id, payload) {
    const body = {};
    if (payload.full_name !== undefined) body.full_name = payload.full_name.trim();
    if (payload.employee_id !== undefined) body.employee_id = payload.employee_id.trim();
    if (payload.email !== undefined) body.email = payload.email.trim();
    if (payload.role !== undefined) body.role = payload.role;

    const response = await fetch(`${API_BASE_URL}/users/${id}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(body)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to update user.');
    }

    return data;
  },

  /**
   * Reset user password by setting a temporary password (Admin only)
   * POST /api/users/:id/reset-password
   * @param {number|string} id
   * @param {string} temporaryPassword
   * @returns {Promise<{message: string}>}
   */
  async resetPassword(id, temporaryPassword) {
    const response = await fetch(`${API_BASE_URL}/users/${id}/reset-password`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ temporary_password: temporaryPassword })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to reset password.');
    }

    return data;
  },

  /**
   * Deactivate or reactivate a user account (Admin only)
   * PATCH /api/users/:id/status
   * @param {number|string} id
   * @param {boolean} isActive
   * @returns {Promise<{message: string, releasedTickets: number}>}
   */
  async setUserActive(id, isActive) {
    const response = await fetch(`${API_BASE_URL}/users/${id}/status`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ is_active: Boolean(isActive) })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to update user status.');
    }

    return data;
  }
};
