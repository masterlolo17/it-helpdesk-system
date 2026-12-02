import { api, API_BASE_URL } from './api';
import { userService } from './userService';
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES
} from '../constants/ticketOptions';


export const ticketService = {
  /**
   * Get metadata lists
   */
  getCategories() {
    return [...TICKET_CATEGORIES];
  },

  getPriorities() {
    return [...TICKET_PRIORITIES];
  },

  getStatuses() {
    return [...TICKET_STATUSES];
  },

  /**
   * Get list of technician user records.
   * Fetches real technicians from GET /api/users/technicians.
   * @returns {Promise<Array<{id: number, full_name: string}>>}
   */
  async getTechnicians() {
    try {
      return await userService.getTechnicians();
    } catch (err) {
      return [
        { id: 2, full_name: 'Marcus Vance', employee_id: 'TECH-101' },
        { id: 3, full_name: 'Sarah Connor', employee_id: 'TECH-102' }
      ];
    }
  },

  /**
   * Fetch tickets belonging strictly to the currently logged in End User from real API
   * GET /api/tickets/my-tickets
   * @returns {Promise<Array>}
   */
  async getTicketsForUser() {
    const token = api.getToken();
    if (!token) {
      throw new Error('Authentication token is missing. Please log in again.');
    }

    const response = await fetch(`${API_BASE_URL}/tickets/my-tickets`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to fetch tickets.');
    }

    return data.map((t) => ({
      id: t.id,
      ticket_code: `INC-2026-${t.id}`,
      subject: t.subject,
      description: t.description,
      category: t.category,
      priority: t.priority || null,
      status: t.status || 'Pending Review',
      submitted_by: t.submitted_by,
      submitted_by_name: t.submitted_by_name,
      submitted_by_employee_id: t.submitted_by_employee_id || null,
      submitted_by_email: t.submitted_by_email || null,
      user_full_name: t.submitted_by_name || 'Unknown',
      user_employee_id: t.submitted_by_employee_id || null,
      user_email: t.submitted_by_email || null,
      assigned_to: t.assigned_to,
      unassign_minutes_left: t.unassign_minutes_left !== undefined && t.unassign_minutes_left !== null ? Number(t.unassign_minutes_left) : null,
      auto_close_minutes_left: t.auto_close_minutes_left !== undefined && t.auto_close_minutes_left !== null ? Number(t.auto_close_minutes_left) : null,
      created_at: t.created_at ? new Date(t.created_at).toLocaleString() : new Date().toLocaleString(),
      updated_at: t.updated_at,
      raw_created_at: t.created_at,
      raw_updated_at: t.updated_at,
      attachments: [],
      comments: []
    }));
  },

  /**
   * Fetch ALL tickets for Technician / Admin view from real backend API
   * GET /api/tickets
   * @returns {Promise<Array>}
   */
  async getAllTickets() {
    const token = api.getToken();
    if (!token) {
      throw new Error('Authentication token is missing. Please log in again.');
    }

    const response = await fetch(`${API_BASE_URL}/tickets`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to fetch tickets.');
    }

    return data.map((t) => ({
      id: t.id,
      ticket_code: `INC-2026-${t.id}`,
      subject: t.subject,
      description: t.description,
      category: t.category,
      priority: t.priority || null,
      status: t.status || 'Pending Review',
      submitted_by: t.submitted_by,
      submitted_by_name: t.submitted_by_name || 'Unknown',
      submitted_by_employee_id: t.submitted_by_employee_id || null,
      submitted_by_email: t.submitted_by_email || null,
      user_full_name: t.submitted_by_name || 'Unknown',
      user_employee_id: t.submitted_by_employee_id || null,
      user_email: t.submitted_by_email || null,
      assigned_to: t.assigned_to,
      assigned_to_id: t.assigned_to,
      assigned_to_name: 'Unassigned',
      unassign_minutes_left: t.unassign_minutes_left !== undefined && t.unassign_minutes_left !== null ? Number(t.unassign_minutes_left) : null,
      auto_close_minutes_left: t.auto_close_minutes_left !== undefined && t.auto_close_minutes_left !== null ? Number(t.auto_close_minutes_left) : null,
      created_at: t.created_at ? new Date(t.created_at).toLocaleString() : new Date().toLocaleString(),
      updated_at: t.updated_at,
      raw_created_at: t.created_at,
      raw_updated_at: t.updated_at,
      attachments: [],
      comments: []
    }));
  },

  /**
   * Fetch single ticket details by ID from real backend API
   * GET /api/tickets/:id
   * @param {number|string} ticketId 
   * @returns {Promise<Object>}
   */
  async getTicketById(ticketId) {
    const token = api.getToken();
    if (!token) {
      throw new Error('Authentication token is missing. Please log in again.');
    }

    const response = await fetch(`${API_BASE_URL}/tickets/${ticketId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to fetch ticket details.');
    }

    return {
      id: data.id,
      ticket_code: `INC-2026-${data.id}`,
      subject: data.subject,
      description: data.description,
      category: data.category,
      priority: data.priority || null,
      status: data.status || 'Pending Review',
      submitted_by: data.submitted_by,
      submitted_by_name: data.submitted_by_name || 'Unknown',
      submitted_by_employee_id: data.submitted_by_employee_id || null,
      submitted_by_email: data.submitted_by_email || null,
      user_full_name: data.submitted_by_name || 'Unknown',
      user_employee_id: data.submitted_by_employee_id || null,
      user_email: data.submitted_by_email || null,
      assigned_to: data.assigned_to,
      assigned_to_id: data.assigned_to,
      assigned_to_name: 'Unassigned',
      unassign_minutes_left: data.unassign_minutes_left !== undefined && data.unassign_minutes_left !== null ? Number(data.unassign_minutes_left) : null,
      auto_close_minutes_left: data.auto_close_minutes_left !== undefined && data.auto_close_minutes_left !== null ? Number(data.auto_close_minutes_left) : null,
      created_at: data.created_at ? new Date(data.created_at).toLocaleString() : new Date().toLocaleString(),
      updated_at: data.updated_at,
      raw_created_at: data.created_at,
      raw_updated_at: data.updated_at,
      attachments: [],
      comments: []
    };
  },

  /**
   * Partial update for a ticket (priority, status, assignToMe) via real backend API
   * PATCH /api/tickets/:id
   * @param {number|string} ticketId 
   * @param {{priority?: string, status?: string, assignToMe?: boolean, assigned_to?: number|null}} payload 
   * @returns {Promise<Object>}
   */
  async updateTicket(ticketId, payload) {
    const token = api.getToken();
    if (!token) {
      throw new Error('Authentication token is missing. Please log in again.');
    }

    const response = await fetch(`${API_BASE_URL}/tickets/${ticketId}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to update ticket.');
    }

    return data;
  },

  /**
   * Submit a new ticket to real backend API (End User action)
   * POST /api/tickets
   */
  async createTicket(arg1, arg2, arg3) {
    const token = api.getToken();
    if (!token) {
      throw new Error('Authentication token is missing. Please log in again.');
    }

    const ticketPayload = (arg3 && typeof arg3 === 'object') ? arg3 : (typeof arg1 === 'object' ? arg1 : {});
    const { subject, category, description } = ticketPayload;

    const response = await fetch(`${API_BASE_URL}/tickets`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ subject, category, description })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to submit ticket.');
    }

    return data;
  },

  /**
   * Technician action: Update ticket priority
   */
  async updateTicketPriority(ticketId, priority) {
    return this.updateTicket(ticketId, { priority });
  },

  /**
   * Technician action: Update ticket status
   */
  async updateTicketStatus(ticketId, status) {
    return this.updateTicket(ticketId, { status });
  },

  /**
   * Technician action: Assign ticket to currently logged-in user via { assignToMe: true }
   */
  async assignToMe(ticketId) {
    return this.updateTicket(ticketId, { assignToMe: true });
  },

  /**
   * Technician action: Unassign a ticket (only allowed when status is exactly "Assigned")
   * Sends { unassign: true } — backend resets assigned_to to null and status to "Pending Review"
   */
  async unassignTicket(ticketId) {
    return this.updateTicket(ticketId, { unassign: true });
  },

  /**
   * Technician action: Assign ticket to technician or unassign
   */
  async assignTicket(ticketId, technicianId, technicianName) {
    const isUnassigned = !technicianId || Number(technicianId) === 0 || technicianName === 'Unassigned';
    const assigned_to = isUnassigned ? null : Number(technicianId);

    return this.updateTicket(ticketId, { assigned_to });
  },

  /**
   * End User action: Reopen a Resolved ticket with a reason.
   * POST /api/tickets/:id/reopen   Body: { reason }
   * @param {number|string} ticketId
   * @param {string} reason  (3-500 chars)
   * @returns {Promise<{ message: string }>}
   */
  async reopenTicket(ticketId, reason) {
    const token = api.getToken();
    if (!token) {
      throw new Error('Authentication token is missing. Please log in again.');
    }

    const response = await fetch(`${API_BASE_URL}/tickets/${ticketId}/reopen`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ reason })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to reopen ticket.');
    }

    return data;
  },

};
