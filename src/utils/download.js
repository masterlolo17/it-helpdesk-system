/**
 * Downloads a Blob as a file in the browser and revokes the created object URL.
 *
 * @param {Blob} blob - The blob data to download
 * @param {string} filename - The name to save the file as
 */
export function downloadBlob(blob, filename) {
  const downloadUrl = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = downloadUrl;
  link.download = filename || 'download';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(downloadUrl);
}

export default downloadBlob;

