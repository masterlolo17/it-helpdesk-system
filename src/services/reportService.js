import { api, API_BASE_URL } from './api';
import { downloadBlob } from '../utils/download';

function getAuthHeaders() {
  const token = api.getToken();
  if (!token) {
    throw new Error('Authentication token is missing. Please log in again.');
  }
  return {
    Authorization: `Bearer ${token}`
  };
}

export const reportService = {
  /**
   * Fetch ticket report summary for the Admin dashboard (Admin only).
   * GET /api/reports/summary?range=30d
   * or GET /api/reports/summary?from=YYYY-MM-DD&to=YYYY-MM-DD
   *
   * @param {string|{range?: string, from?: string, to?: string}} params
   * @returns {Promise<Object>}
   */
  async getSummary(params = '30d') {
    const query = new URLSearchParams();

    if (typeof params === 'string') {
      if (params) query.append('range', params);
    } else if (params && typeof params === 'object') {
      const { range, from, to } = params;
      if (from || to) {
        if (from) query.append('from', from);
        if (to) query.append('to', to);
      } else if (range) {
        query.append('range', range);
      }
    }

    const qs = query.toString();
    const url = `${API_BASE_URL}/reports/summary${qs ? `?${qs}` : ''}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        ...getAuthHeaders(),
        'Content-Type': 'application/json'
      }
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to fetch report summary.');
    }

    return data;
  },

  /**
   * Download report as CSV file from the backend (Admin only).
   * GET /api/reports/export?range=... or ?from=...&to=...
   *
   * @param {string|{range?: string, from?: string, to?: string}} period
   * @returns {Promise<{ filename: string }>}
   */
  async downloadReportCsv(period = {}) {
    const query = new URLSearchParams();

    if (typeof period === 'string') {
      if (period) query.append('range', period);
    } else if (period && typeof period === 'object') {
      const { range, from, to } = period;
      if (from || to) {
        if (from) query.append('from', from);
        if (to) query.append('to', to);
      } else if (range) {
        query.append('range', range);
      }
    }

    const qs = query.toString();
    const url = `${API_BASE_URL}/reports/export${qs ? `?${qs}` : ''}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: getAuthHeaders()
    });

    if (!response.ok) {
      let errorMsg = 'Failed to export report CSV.';
      try {
        const errJson = await response.json();
        if (errJson.message) errorMsg = errJson.message;
      } catch (_) {
        // Fallback
      }
      throw new Error(errorMsg);
    }

    // Try reading filename from Content-Disposition header
    const disposition = response.headers.get('Content-Disposition') || response.headers.get('content-disposition');
    let filename = '';
    if (disposition) {
      const match = disposition.match(/filename=["']?([^"';]+)["']?/i);
      if (match && match[1]) {
        filename = match[1].trim();
      }
    }

    if (!filename) {
      filename = 'ticket_report.csv';
    }

    const blob = await response.blob();
    downloadBlob(blob, filename);

    return { filename };
  },

  /**
   * Log that the report was printed or saved as PDF.
   * POST /api/reports/print-log  Body: { range } or { from, to }
   *
   * @param {string|{range?: string, from?: string, to?: string}} period
   * @returns {Promise<{ message: string }>}
   */
  async logPrint(period = {}) {
    let body = {};
    if (typeof period === 'string') {
      body = { range: period };
    } else if (period && typeof period === 'object') {
      const { range, from, to } = period;
      if (from || to) {
        body = { from, to };
      } else if (range) {
        body = { range };
      }
    }

    const response = await fetch(`${API_BASE_URL}/reports/print-log`, {
      method: 'POST',
      headers: {
        ...getAuthHeaders(),
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Failed to record report print.');
    }
    return data;
  }
};

export default reportService;
