import { api, API_BASE_URL } from './api';
import { downloadBlob } from '../utils/download';

function getAuthHeader() {
  const token = api.getToken();
  if (!token) throw new Error('Authentication token is missing. Please log in again.');
  return { Authorization: `Bearer ${token}` };
}

export const attachmentService = {
  /**
   * Fetch attachment metadata for a ticket.
   * GET /api/attachments/:ticketId
   * @param {number|string} ticketId
   * @returns {Promise<Array<{ id, original_name, mime_type, size_bytes, created_at, uploaded_by_name }>>}
   */
  async getAttachments(ticketId) {
    const res = await fetch(`${API_BASE_URL}/attachments/${ticketId}`, {
      method: 'GET',
      headers: {
        ...getAuthHeader(),
        'Content-Type': 'application/json'
      }
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || 'Failed to fetch attachments.');
    }
    return data;
  },

  /**
   * Upload up to 3 files for a ticket.
   * POST /api/attachments/:ticketId
   * Uses multipart/form-data with field name "files".
   * Note: Do NOT set Content-Type header manually; the browser sets the boundary.
   *
   * @param {number|string} ticketId
   * @param {Array<File>|FileList} files
   * @returns {Promise<{ message: string, count: number }>}
   */
  async uploadAttachments(ticketId, files) {
    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
      formData.append('files', files[i]);
    }

    const res = await fetch(`${API_BASE_URL}/attachments/${ticketId}`, {
      method: 'POST',
      headers: getAuthHeader(), // Only Authorization header; NO Content-Type
      body: formData
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || 'Failed to upload attachments.');
    }
    return data;
  },

  /**
   * Upload up to 3 proof images for a ticket (assigned technician only).
   * POST /api/attachments/:ticketId/proof
   * Uses multipart/form-data with field name "files".
   *
   * @param {number|string} ticketId
   * @param {Array<File>|FileList} files
   * @returns {Promise<{ message: string, count: number }>}
   */
  async uploadProof(ticketId, files) {
    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
      formData.append('files', files[i]);
    }

    const res = await fetch(`${API_BASE_URL}/attachments/${ticketId}/proof`, {
      method: 'POST',
      headers: getAuthHeader(),
      body: formData
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || 'Failed to upload proof.');
    }
    return data;
  },

  /**
   * Fetch an attachment file as a blob and return an object URL for preview.
   * Caller must revoke the object URL when the preview closes.
   * GET /api/attachments/file/:id
   *
   * @param {number|string} id
   * @returns {Promise<string>}
   */
  async previewAttachment(id) {
    const res = await fetch(`${API_BASE_URL}/attachments/file/${id}`, {
      method: 'GET',
      headers: getAuthHeader()
    });

    if (!res.ok) {
      let errorMsg = 'Failed to load preview.';
      try {
        const errJson = await res.json();
        if (errJson.message) errorMsg = errJson.message;
      } catch (_) {
        // Fallback
      }
      throw new Error(errorMsg);
    }

    const blob = await res.blob();
    return window.URL.createObjectURL(blob);
  },

  /**
   * Download a single attachment file.
   * GET /api/attachments/file/:id
   * Requires Authorization header. Fetches the binary, converts to blob,
   * creates object URL, triggers download, and revokes object URL.
   *
   * @param {number|string} id
   * @param {string} originalName
   * @returns {Promise<void>}
   */
  async downloadAttachment(id, originalName) {
    const res = await fetch(`${API_BASE_URL}/attachments/file/${id}`, {
      method: 'GET',
      headers: getAuthHeader()
    });

    if (!res.ok) {
      let errorMsg = 'Failed to download file.';
      try {
        const errJson = await res.json();
        if (errJson.message) errorMsg = errJson.message;
      } catch (_) {
        // Fallback to default message
      }
      throw new Error(errorMsg);
    }

    const blob = await res.blob();
    downloadBlob(blob, originalName || 'download');
  },

  /**
   * Delete a single attachment file.
   * DELETE /api/attachments/file/:id
   * @param {number|string} id
   * @returns {Promise<{ message: string }>}
   */
  async deleteAttachment(id) {
    const res = await fetch(`${API_BASE_URL}/attachments/file/${id}`, {
      method: 'DELETE',
      headers: getAuthHeader()
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || 'Failed to remove attachment.');
    }
    return data;
  }
};
