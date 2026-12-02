import { api, API_BASE_URL } from './api';

export const authService = {
  /**
   * Authenticate user with Username + Password + Portal
   * POST /api/auth/login
   * @param {string} username 
   * @param {string} password 
   * @param {string} portal 
   * @returns {Promise<{token: string, user: Object}>}
   */
  async login(username, password, portal) {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ username, password, portal })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Invalid username or password.');
    }

    const { token, user } = data;

    // Normalize user object for frontend consumption
    const normalizedUser = {
      id: user.id,
      username: user.username,
      role: user.role,
      fullName: user.fullName,
      full_name: user.fullName,
      mustChangePassword: Boolean(user.mustChangePassword),
      must_change_password: Boolean(user.mustChangePassword)
    };

    // Store token and user object in memory and localStorage
    api.setSession(token, normalizedUser);

    return {
      token,
      user: normalizedUser
    };
  },

  /**
   * Force Change Password screen action
   * POST /api/auth/change-password
   * @param {number|string} userId 
   * @param {string} currentPassword 
   * @param {string} newPassword 
   * @returns {Promise<Object>}
   */
  async changePassword(userId, currentPassword, newPassword) {
    const currentUser = api.getStoredUser();
    const username = currentUser?.username;

    if (!username) {
      throw new Error('User session expired. Please log in again.');
    }

    const response = await fetch(`${API_BASE_URL}/auth/change-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        username,
        currentPassword,
        newPassword
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to update password.');
    }

    const updatedUser = {
      ...currentUser,
      mustChangePassword: false,
      must_change_password: false
    };

    api.updateStoredUser({
      mustChangePassword: false,
      must_change_password: false
    });

    return updatedUser;
  },

  /**
   * Get currently logged-in user from session
   * @returns {Promise<Object|null>}
   */
  async getCurrentUser() {
    return api.getStoredUser();
  },

  /**
   * Logout user and revoke in-memory and localStorage session
   * @returns {Promise<void>}
   */
  async logout() {
    api.clearSession();
  }
};
