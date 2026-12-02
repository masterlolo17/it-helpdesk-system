const express = require('express');
const router = express.Router();
const db = require('../config/db');
const verifyToken = require('../middleware/authMiddleware');
const { logAction } = require('../utils/auditLogger');
const { notifyUser } = require('../utils/notifier');

async function getTicket(ticketId) {
    const [rows] = await db.query('SELECT * FROM tickets WHERE id = ?', [ticketId]);
    return rows[0] || null;
}

// Get comments of a ticket
router.get('/:ticketId', verifyToken, async (req, res) => {
    try {
        const ticket = await getTicket(req.params.ticketId);
        if (!ticket) {
            return res.status(404).json({ message: 'Ticket not found.' });
        }

        const isStaff = req.user.role === 'technician' || req.user.role === 'admin';

        // End Users can only see comments on their OWN tickets
        if (!isStaff && ticket.submitted_by !== req.user.id) {
            return res.status(404).json({ message: 'Ticket not found.' });
        }

        let sql = `SELECT c.id, c.message, c.is_internal, c.created_at,
                          u.full_name AS author_name, u.role AS author_role
                   FROM comments c
                   JOIN users u ON c.user_id = u.id
                   WHERE c.ticket_id = ?`;

        // Internal notes are NEVER sent to End Users
        if (!isStaff) {
            sql += ' AND c.is_internal = FALSE';
        }

        sql += ' ORDER BY c.created_at ASC';

        const [rows] = await db.query(sql, [req.params.ticketId]);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Something went wrong. Please try again.' });
    }
});

// Post a comment on a ticket
router.post('/:ticketId', verifyToken, async (req, res) => {
    const { message, isInternal } = req.body;
    const wantsInternal = isInternal === true;

    if (typeof message !== 'string' || !message.trim()) {
        return res.status(400).json({ message: 'Message cannot be empty.' });
    }
    if (message.length > 2000) {
        return res.status(400).json({ message: 'Message is too long (max 2000 characters).' });
    }

    try {
        const ticket = await getTicket(req.params.ticketId);
        if (!ticket) {
            return res.status(404).json({ message: 'Ticket not found.' });
        }

        const role = req.user.role;

        if (role === 'admin') {
            return res.status(403).json({ message: 'Administrators cannot post comments on tickets.' });
        }

        if (role === 'end_user') {
            if (ticket.submitted_by !== req.user.id) {
                return res.status(404).json({ message: 'Ticket not found.' });
            }
            if (wantsInternal) {
                return res.status(403).json({ message: 'Access denied.' });
            }
        }

        if (role === 'technician' && !wantsInternal) {
            if (ticket.assigned_to !== req.user.id) {
                return res.status(403).json({ message: 'Only the assigned technician can reply to the requester.' });
            }
        }

        // Checked AFTER the access rules, so nobody can learn the status of a ticket that is not theirs
        if (ticket.status === 'Closed') {
            return res.status(400).json({ message: 'This ticket is closed. No more comments can be added.' });
        }

        const [result] = await db.query(
            `INSERT INTO comments (ticket_id, user_id, message, is_internal)
             VALUES (?, ?, ?, ?)`,
            [req.params.ticketId, req.user.id, message.trim(), wantsInternal]
        );

        // The message text is NOT logged, only the fact that it happened
        logAction(
            req,
            wantsInternal ? 'INTERNAL_NOTE_POSTED' : 'COMMENT_POSTED',
            `Ticket #${req.params.ticketId}`
        );

        // Notifications (never include the message text)
        if (!wantsInternal && role === 'technician') {
            notifyUser(ticket.submitted_by, ticket.id, 'COMMENT_POSTED', `New reply from ${req.user.username}.`);
        }
        if (!wantsInternal && role === 'end_user' && ticket.assigned_to) {
            notifyUser(ticket.assigned_to, ticket.id, 'COMMENT_POSTED', 'The requester replied to the ticket.');
        }
        if (wantsInternal && ticket.assigned_to && ticket.assigned_to !== req.user.id) {
            notifyUser(ticket.assigned_to, ticket.id, 'INTERNAL_NOTE_POSTED', `New internal note from ${req.user.username}.`);
        }

        res.status(201).json({ message: 'Comment posted.', commentId: result.insertId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Something went wrong. Please try again.' });
    }
});

module.exports = router;