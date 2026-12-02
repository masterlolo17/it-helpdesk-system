export const LOG_ACTION_LABELS = {
  LOGIN: 'Signed in',
  LOGIN_WRONG_PORTAL: 'Sign-in on the wrong login page',
  LOGIN_FAILED: 'Failed sign-in',
  LOGIN_BLOCKED: 'Blocked sign-in (inactive account)',
  PASSWORD_CHANGED: 'Password changed',
  PASSWORD_CHANGE_FAILED: 'Failed password change',
  TICKET_CREATED: 'Ticket created',
  PRIORITY_CHANGED: 'Priority changed',
  STATUS_CHANGED: 'Status changed',
  TICKET_ASSIGNED: 'Ticket assigned',
  TICKET_UNASSIGNED: 'Ticket unassigned',
  REMINDER_SENT: 'Reminder sent to technicians',
  TICKET_REOPENED: 'Ticket reopened by requester',
  TICKET_AUTO_CLOSED: 'Ticket closed automatically',
  COMMENT_POSTED: 'Public reply',
  INTERNAL_NOTE_POSTED: 'Internal note',
  ATTACHMENT_UPLOADED: 'File uploaded',
  ATTACHMENT_DOWNLOADED: 'File downloaded',
  ATTACHMENT_DELETED: 'File removed',
  USER_CREATED: 'User created',
  USER_UPDATED: 'User edited',
  PASSWORD_RESET: 'Password reset by admin',
  USER_DEACTIVATED: 'Account deactivated',
  USER_REACTIVATED: 'Account reactivated',
  REPORT_EXPORTED: 'Report exported',
  REPORT_PRINTED: 'Report printed or saved as PDF'
};

export const SECURITY_WARNING_ACTIONS = new Set([
  'LOGIN_FAILED',
  'LOGIN_BLOCKED',
  'PASSWORD_CHANGE_FAILED'
]);

export const LOG_GROUP_OPTIONS = [
  { value: '', label: 'All activity' },
  { value: 'signins', label: 'Sign-ins and passwords' },
  { value: 'tickets', label: 'Tickets' },
  { value: 'comments', label: 'Comments and notes' },
  { value: 'files', label: 'Files' },
  { value: 'users', label: 'User management' },
  { value: 'reports', label: 'Reports and exports' }
];

export function getActionLabel(action) {
  return LOG_ACTION_LABELS[action] || action;
}

export function isSecurityWarning(action) {
  return SECURITY_WARNING_ACTIONS.has(action);
}
