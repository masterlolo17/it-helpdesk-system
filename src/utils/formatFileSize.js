/**
 * Format raw bytes into a human-readable file size string.
 * Examples: "0 B", "500 B", "12 KB", "1.2 MB", "4.5 GB"
 *
 * @param {number|null|undefined} bytes
 * @returns {string}
 */
export function formatFileSize(bytes) {
  if (bytes === null || bytes === undefined || isNaN(bytes) || bytes <= 0) {
    return '0 B';
  }

  const k = 1024;
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  if (i === 0) {
    return `${bytes} B`;
  }

  const value = bytes / Math.pow(k, i);
  // Show clean single-decimal or integer, e.g. "12 KB", "1.2 MB"
  const formatted = parseFloat(value.toFixed(1));
  return `${formatted} ${units[i]}`;
}
