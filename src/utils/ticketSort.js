/**
 * Parses dates into epoch milliseconds, handling ISO strings, MySQL "YYYY-MM-DD HH:mm:ss" UTC strings,
 * or localized date strings.
 *
 * @param {string|Date|null|undefined} val
 * @returns {number}
 */
export function parseTicketTimestamp(val) {
  if (!val) return 0;
  if (val instanceof Date) return val.getTime();

  let str = String(val).trim();
  if (!str) return 0;

  // Normalise MySQL UTC string "YYYY-MM-DD HH:mm:ss"
  if (/^\d{4}-\d{2}-\d{2}\s\d{2}:\d{2}:\d{2}/.test(str)) {
    str = str.replace(' ', 'T') + 'Z';
  }

  const timestamp = new Date(str).getTime();
  return isNaN(timestamp) ? 0 : timestamp;
}

const PRIORITY_RANK = {
  // 0: No priority yet / Needs triage
  Critical: 1,
  High: 2,
  Medium: 3,
  Low: 4
};

/**
 * Returns a priority numeric rank for sorting.
 * Group order:
 * (1) no priority yet (needs triage) -> 0
 * (2) Critical -> 1
 * (3) High -> 2
 * (4) Medium -> 3
 * (5) Low -> 4
 *
 * @param {string|null|undefined} priority
 * @returns {number}
 */
export function getPriorityRank(priority) {
  if (!priority || priority === 'None' || priority === 'Not set' || priority === 'Needs triage') {
    return 0;
  }
  return PRIORITY_RANK[priority] ?? 5;
}

/**
 * Shared sorting helper for tickets.
 *
 * Requirements:
 * - Open, Unassigned, Assigned to Me:
 *   group by priority in this order:
 *     (1) no priority yet (needs triage),
 *     (2) Critical,
 *     (3) High,
 *     (4) Medium,
 *     (5) Low.
 *   Inside each group, the OLDEST ticket comes first (by created_at).
 *
 * - Resolved, Archive, All:
 *   newest first by updated_at (fallback to created_at).
 *
 * @param {Array} tickets
 * @param {string} tab
 * @returns {Array} sorted tickets
 */
export function sortTickets(tickets, tab = 'Open') {
  if (!Array.isArray(tickets)) return [];

  const priorityTabs = ['Open', 'Unassigned', 'Assigned to Me'];
  const isPriorityGrouped = priorityTabs.includes(tab);

  return [...tickets].sort((a, b) => {
    if (isPriorityGrouped) {
      const rankA = getPriorityRank(a.priority);
      const rankB = getPriorityRank(b.priority);
      if (rankA !== rankB) {
        return rankA - rankB;
      }

      // Inside each group, the OLDEST ticket comes first (by created_at)
      const createdA = parseTicketTimestamp(a.raw_created_at || a.created_at || a.dateSubmitted);
      const createdB = parseTicketTimestamp(b.raw_created_at || b.created_at || b.dateSubmitted);
      if (createdA !== createdB) {
        return createdA - createdB; // Ascending: oldest first
      }

      return (Number(a.id) || 0) - (Number(b.id) || 0);
    } else {
      // Resolved, Archive, All: newest first by updated_at (fallback to created_at)
      const dateA =
        parseTicketTimestamp(a.raw_updated_at || a.updated_at) ||
        parseTicketTimestamp(a.raw_created_at || a.created_at || a.dateSubmitted);
      const dateB =
        parseTicketTimestamp(b.raw_updated_at || b.updated_at) ||
        parseTicketTimestamp(b.raw_created_at || b.created_at || b.dateSubmitted);

      if (dateA !== dateB) {
        return dateB - dateA; // Descending: newest first
      }

      return (Number(b.id) || 0) - (Number(a.id) || 0);
    }
  });
}
