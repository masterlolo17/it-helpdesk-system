/**
 * Formats a duration in seconds into short, human-readable text.
 * Examples:
 *   - 45      -> "45 sec"
 *   - 720     -> "12 min"
 *   - 8100    -> "2 h 15 min"
 *   - 97200   -> "1 d 3 h"
 *   - null    -> "-"
 *
 * @param {number|string|null|undefined} seconds
 * @returns {string} Short formatted duration or "-" if null / invalid
 */
export function formatDuration(seconds) {
  if (seconds === null || seconds === undefined || seconds === '' || isNaN(seconds)) {
    return '-';
  }

  const totalSecs = Math.round(Number(seconds));
  if (totalSecs < 0) {
    return '-';
  }

  if (totalSecs === 0) {
    return '0 sec';
  }

  if (totalSecs < 60) {
    return `${totalSecs} sec`;
  }

  const days = Math.floor(totalSecs / 86400);
  const remFromDays = totalSecs % 86400;
  const hours = Math.floor(remFromDays / 3600);
  const remFromHours = remFromDays % 3600;
  const mins = Math.floor(remFromHours / 60);

  if (days > 0) {
    return hours > 0 ? `${days} d ${hours} h` : `${days} d`;
  }

  if (hours > 0) {
    return mins > 0 ? `${hours} h ${mins} min` : `${hours} h`;
  }

  return `${mins} min`;
}

export default formatDuration;
