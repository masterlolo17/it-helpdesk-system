import { userService } from './userService';
import { ticketService } from './ticketService';
import { logService } from './logService';

export const adminService = {
  /**
   * Fetch all users from real backend API
   * @returns {Promise<Array>}
   */
  async getAllUsers() {
    return userService.getAllUsers();
  },

  /**
   * Create a new user account via real backend API
   * @param {{full_name, username, employee_id, temporary_password, temp_password, role}} userData
   * @returns {Promise<Object>}
   */
  async createUser(userData) {
    return userService.createUser(userData);
  },

  /**
   * Update an existing user via real backend API
   * @param {number|string} id
   * @param {{full_name?: string, employee_id?: string, role?: string}} payload
   * @returns {Promise<{message: string, releasedTickets: number}>}
   */
  async updateUser(id, payload) {
    return userService.updateUser(id, payload);
  },

  /**
   * Alias for updateUser
   */
  async editUser(id, payload) {
    return userService.updateUser(id, payload);
  },

  /**
   * Reset user password via real backend API
   * @param {number|string} id
   * @param {string} temporaryPassword
   * @returns {Promise<{message: string}>}
   */
  async resetPassword(id, temporaryPassword) {
    return userService.resetPassword(id, temporaryPassword);
  },

  /**
   * Set user active / inactive status via real backend API
   * @param {number|string} id
   * @param {boolean} isActive
   * @returns {Promise<{message: string, releasedTickets: number}>}
   */
  async setUserActive(id, isActive) {
    return userService.setUserActive(id, isActive);
  },

  /**
   * Alias for setUserActive
   */
  async toggleUserStatus(id, isActive) {
    return userService.setUserActive(id, isActive);
  },

  /**
   * Get admin overview stat counts computed from real backend users and tickets data
   * @returns {Promise<{totalUsers: number, totalTechnicians: number, openTickets: number, closedTickets: number}>}
   */
  async getOverviewStats() {
    try {
      const [allUsers, allTickets] = await Promise.all([
        userService.getAllUsers(),
        ticketService.getAllTickets()
      ]);

      const managedUsers = allUsers.filter((u) => u.role !== 'admin');
      const totalUsers = managedUsers.length;
      const totalTechnicians = managedUsers.filter((u) => u.role === 'technician').length;
      const openTickets = allTickets.filter(
        (t) => t.status !== 'Resolved' && t.status !== 'Closed'
      ).length;
      const closedTickets = allTickets.filter(
        (t) => t.status === 'Resolved' || t.status === 'Closed'
      ).length;

      return { totalUsers, totalTechnicians, openTickets, closedTickets };
    } catch (err) {
      return { totalUsers: 0, totalTechnicians: 0, openTickets: 0, closedTickets: 0 };
    }
  },

  /**
   * Fetch recent activity logs via real logService (Overview preview)
   * @param {{ group?: string, pageSize?: number }} [options]
   * @returns {Promise<Array>}
   */
  async getSystemLogs({ group = 'tickets', pageSize = 5 } = {}) {
    try {
      const data = await logService.getLogs({ page: 1, pageSize, group });
      return data.logs || [];
    } catch (err) {
      return [];
    }
  }
};
