export const TICKET_TAB_VALUES = {
  OPEN: 'Open',
  UNASSIGNED: 'Unassigned',
  ASSIGNED_TO_ME: 'Assigned to Me',
  RESOLVED: 'Resolved',
  ARCHIVE: 'Archive',
  ALL: 'All'
};

export const BASE_TECHNICIAN_TABS = [
  { value: 'Open', label: 'Open' },
  { value: 'Unassigned', label: 'Unassigned' },
  { value: 'Assigned to Me', label: 'Assigned to Me' },
  { value: 'Resolved', label: 'Resolved' },
  { value: 'Archive', label: 'Archive' },
  { value: 'All', label: 'All' }
];

export const BASE_ADMIN_TABS = [
  { value: 'Open', label: 'Open' },
  { value: 'Unassigned', label: 'Unassigned' },
  { value: 'Resolved', label: 'Resolved' },
  { value: 'Archive', label: 'Archive' },
  { value: 'All', label: 'All' }
];

/**
 * Returns tab definitions with counts formatted into labels for Open and Unassigned.
 * Example: "Open (5)", "Unassigned (3)"
 *
 * @param {'technician'|'admin'} role
 * @param {{ openCount?: number, unassignedCount?: number }} counts
 * @returns {Array<{ value: string, label: string }>}
 */
export function getTicketTabs(role = 'technician', counts = {}) {
  const base = role === 'admin' ? BASE_ADMIN_TABS : BASE_TECHNICIAN_TABS;
  return base.map((tab) => {
    if (tab.value === 'Open' && counts.openCount !== undefined) {
      return { ...tab, label: `Open (${counts.openCount})` };
    }
    if (tab.value === 'Unassigned' && counts.unassignedCount !== undefined) {
      return { ...tab, label: `Unassigned (${counts.unassignedCount})` };
    }
    return tab;
  });
}

/**
 * Checks whether a ticket satisfies the tab criteria:
 * - Open: status is Pending Review, Assigned, or In Progress
 * - Unassigned: assigned_to is null AND status is not Closed
 * - Assigned to Me: assigned_to equals the logged-in user's id AND status is Assigned or In Progress
 * - Resolved: status is Resolved
 * - Archive: status is Closed
 * - All: everything
 *
 * @param {Object} ticket
 * @param {string} tab
 * @param {number|string|null} currentUserId
 * @returns {boolean}
 */
export function matchesTicketTab(ticket, tab, currentUserId = null) {
  switch (tab) {
    case 'Open':
      return (
        ticket.status === 'Pending Review' ||
        ticket.status === 'Assigned' ||
        ticket.status === 'In Progress'
      );
    case 'Unassigned': {
      const assignedId = ticket.assigned_to_id || ticket.assigned_to;
      const isUnassigned = !assignedId || ticket.assigned_to_name === 'Unassigned';
      return isUnassigned && ticket.status !== 'Closed';
    }
    case 'Assigned to Me': {
      const assignedId = ticket.assigned_to_id || ticket.assigned_to;
      return (
        Number(assignedId) === Number(currentUserId) &&
        (ticket.status === 'Assigned' || ticket.status === 'In Progress')
      );
    }
    case 'Resolved':
      return ticket.status === 'Resolved';
    case 'Archive':
      return ticket.status === 'Closed';
    case 'All':
    default:
      return true;
  }
}

/**
 * Shared filter helper for Technician queue and Admin Tickets tab.
 * Applies tab filtering, search box, category, priority, and status filters.
 *
 * @param {Array} tickets
 * @param {Object} options
 * @returns {Array}
 */
export function filterTickets(tickets, {
  tab = 'Open',
  currentUserId = null,
  searchQuery = '',
  categoryFilter = 'All',
  priorityFilter = 'All',
  statusFilter = 'All'
} = {}) {
  if (!Array.isArray(tickets)) return [];

  const q = (searchQuery || '').trim().toLowerCase();

  return tickets.filter((ticket) => {
    // 1. Tab criteria
    if (!matchesTicketTab(ticket, tab, currentUserId)) {
      return false;
    }

    // 2. Search query (Ticket ID / Code, Subject, Requester Name)
    if (q) {
      const code = (ticket.ticket_code || String(ticket.id)).toLowerCase();
      const subject = (ticket.subject || '').toLowerCase();
      const requester = (ticket.user_full_name || ticket.submitted_by_name || '').toLowerCase();
      if (!code.includes(q) && !subject.includes(q) && !requester.includes(q)) {
        return false;
      }
    }

    // 3. Category filter
    if (categoryFilter !== 'All' && ticket.category !== categoryFilter) {
      return false;
    }

    // 4. Priority filter
    if (priorityFilter !== 'All') {
      if (priorityFilter === 'Needs triage' || priorityFilter === 'None') {
        if (ticket.priority && ticket.priority !== 'None' && ticket.priority !== 'Not set') {
          return false;
        }
      } else if (ticket.priority !== priorityFilter) {
        return false;
      }
    }

    // 5. Status filter
    if (statusFilter !== 'All' && ticket.status !== statusFilter) {
      return false;
    }

    return true;
  });
}
