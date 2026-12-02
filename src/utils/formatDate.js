/**
 * Formats a date/datetime value into the browser's local timezone using
 * the same approach as ticket `created_at` formatting in ticketService.js.
 *
 * Accepts:
 *   - ISO 8601 strings  (e.g. "2026-10-10T07:55:00.000Z")
 *   - MySQL datetime strings without a timezone marker
 *     (e.g. "2026-10-10 07:55:00") — these are treated as UTC by
 *     appending a "Z" so the browser converts them correctly to local time.
 *   - Date objects
 *
 * @param {string|Date|null|undefined} value
 * @returns {string}  Locale-formatted datetime string, e.g. "10/10/2026, 3:55:00 PM"
 */
export function formatDateTime(value) {
  if (!value) return '';

  // MySQL returns "YYYY-MM-DD HH:mm:ss" with no timezone indicator.
  // Without a suffix, `new Date()` interprets it as LOCAL time in most
  // browsers — but the stored value is UTC. Normalise to ISO 8601 UTC
  // by replacing the space with "T" and appending "Z".
  let normalized = value;
  if (typeof value === 'string' && !value.includes('T') && !value.endsWith('Z')) {
    normalized = value.replace(' ', 'T') + 'Z';
  }

  const d = new Date(normalized);
  if (isNaN(d.getTime())) return String(value); // Fallback: return as-is

  return d.toLocaleString();
}

/**
 * Formats a "YYYY-MM" string or date value into "MMM YYYY" (e.g. "Oct 2026").
 * @param {string|Date|null|undefined} value
 * @returns {string} Formatted month string (e.g. "Oct 2026")
 */
export function formatMonthYear(value) {
  if (!value) return '';

  if (typeof value === 'string' && /^\d{4}-\d{2}$/.test(value)) {
    const [year, month] = value.split('-');
    const d = new Date(Number(year), Number(month) - 1, 1);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    }
  }

  const d = new Date(value);
  if (isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

