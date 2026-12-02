// Centralized API client service with localStorage session persistence
export { API_BASE_URL } from '../constants/config';

let memoryToken = localStorage.getItem('helpdesk_token') || null;
let memoryUser = null;
let sessionExpiredCallback = null;

try {
  const savedUserStr = localStorage.getItem('helpdesk_user');
  if (savedUserStr) {
    memoryUser = JSON.parse(savedUserStr);
  }
} catch (e) {
  memoryUser = null;
}

export const api = {
  // Simulate network delay if needed
  delay: (ms = 350) => new Promise((resolve) => setTimeout(resolve, ms)),

  getToken: () => {
    return memoryToken || localStorage.getItem('helpdesk_token');
  },

  setSession: (token, user) => {
    memoryToken = token;
    memoryUser = user;
    if (token) {
      localStorage.setItem('helpdesk_token', token);
    } else {
      localStorage.removeItem('helpdesk_token');
    }
    if (user) {
      localStorage.setItem('helpdesk_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('helpdesk_user');
    }
  },

  clearSession: () => {
    memoryToken = null;
    memoryUser = null;
    localStorage.removeItem('helpdesk_token');
    localStorage.removeItem('helpdesk_user');
  },

  getStoredUser: () => {
    if (memoryUser) return memoryUser;
    try {
      const savedUserStr = localStorage.getItem('helpdesk_user');
      if (savedUserStr) {
        memoryUser = JSON.parse(savedUserStr);
        return memoryUser;
      }
    } catch (e) {
      return null;
    }
    return null;
  },

  updateStoredUser: (partialUser) => {
    const current = api.getStoredUser() || {};
    memoryUser = { ...current, ...partialUser };
    localStorage.setItem('helpdesk_user', JSON.stringify(memoryUser));
    return memoryUser;
  },

  onSessionExpired: (callback) => {
    sessionExpiredCallback = callback;
    return () => {
      if (sessionExpiredCallback === callback) {
        sessionExpiredCallback = null;
      }
    };
  },

  notifySessionExpired: (message, user) => {
    if (sessionExpiredCallback) {
      sessionExpiredCallback(message, user);
    }
  }
};

// Intercept authenticated fetch responses to handle inactive accounts and expired tokens globally
const originalFetch = window.fetch;
window.fetch = async (...args) => {
  const response = await originalFetch(...args);

  if (response.status === 401 || response.status === 403) {
    try {
      const url = typeof args[0] === 'string' ? args[0] : (args[0]?.url || '');
      // Do not treat the unauthenticated login endpoint as a session expiration trigger
      if (!url.includes('/api/auth/login')) {
        const clone = response.clone();
        const data = await clone.json();
        const sessionExpiredMessages = [
          'Your account is inactive. Please contact your Administrator.',
          'Invalid or expired token.'
        ];
        if (data && sessionExpiredMessages.includes(data.message)) {
          const currentUser = api.getStoredUser();
          api.clearSession();
          api.notifySessionExpired(data.message, currentUser);
        }
      }
    } catch (e) {
      // Ignore JSON parse errors
    }
  }

  return response;
};
