const express = require('express');
const router = express.Router();
const db = require('../config/db');
const verifyToken = require('../middleware/authMiddleware');
const requireAdmin = require('../middleware/requireAdmin');

// Groups of audit actions, so the dashboard can ask for one kind of activity
const ACTION_GROUPS = {
    tickets: ['TICKET_CREATED', 'PRIORITY_CHANGED', 'STATUS_CHANGED', 'TICKET_ASSIGNED', 'TICKET_UNASSIGNED', 'REMINDER_SENT', 'TICKET_REOPENED', 'TICKET_AUTO_CLOSED'],
    comments: ['COMMENT_POSTED', 'INTERNAL_NOTE_POSTED'],
    files: ['ATTACHMENT_UPLOADED', 'ATTACHMENT_DOWNLOADED', 'ATTACHMENT_DELETED'],
    signins: ['LOGIN', 'LOGIN_FAILED', 'LOGIN_BLOCKED', 'LOGIN_WRONG_PORTAL', 'PASSWORD_CHANGED', 'PASSWORD_CHANGE_FAILED'],
    users: ['USER_CREATED', 'USER_UPDATED', 'PASSWORD_RESET', 'USER_DEACTIVATED', 'USER_REACTIVATED'],
    reports: ['REPORT_EXPORTED', 'REPORT_PRINTED'],
};

// Get audit logs (Admin only). Newest first, with paging, search, and an optional group.
// Example: /api/logs?page=1&pageSize=20&group=tickets&search=High
router.get('/', verifyToken, requireAdmin, async (req, res) => {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const pageSize = Math.min(Math.max(parseInt(req.query.pageSize, 10) || 20, 1), 100);
    const offset = (page - 1) * pageSize;
    const search = String(req.query.search || '').trim().slice(0, 100);

    const requestedGroup = req.query.group;
    const group =
        typeof requestedGroup === 'string' && Object.prototype.hasOwnProperty.call(ACTION_GROUPS, requestedGroup)
            ? requestedGroup
            : null;

    const conditions = [];
    const params = [];

    if (group) {
        conditions.push('action IN (?)');
        params.push(ACTION_GROUPS[group]);
    }

    if (search) {
        conditions.push('(username LIKE ? OR action LIKE ? OR details LIKE ? OR ip_address LIKE ?)');
        const like = `%${search}%`;
        params.push(like, like, like, like);
    }

    const whereSql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    try {
        const [logs] = await db.query(
            `SELECT id, user_id, username, role, action, details, ip_address, created_at
             FROM audit_logs ${whereSql}
             ORDER BY id DESC
             LIMIT ? OFFSET ?`,
            [...params, pageSize, offset]
        );

        const [countRows] = await db.query(
            `SELECT COUNT(*) AS total FROM audit_logs ${whereSql}`,
            params
        );

        res.json({ total: countRows[0].total, page, pageSize, logs });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Something went wrong. Please try again.' });
    }
});

module.exports = router;