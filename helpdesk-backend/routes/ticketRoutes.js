const express = require('express');
const router = express.Router();
const db = require('../config/db');
const verifyToken = require('../middleware/authMiddleware');
const { logAction } = require('../utils/auditLogger');
const { notifyUser, notifyTechnicians, emailUser } = require('../utils/notifier');
const { AUTO_CLOSE_AFTER_DAYS, AUTO_CLOSE_MINUTES } = require('../utils/autoClose');

const VALID_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const VALID_STATUSES = ['Pending Review', 'Assigned', 'In Progress', 'Resolved', 'Closed'];

// A technician may return a ticket to the queue only within this many hours
// after taking it. Change it with UNASSIGN_LIMIT_HOURS in .env (default 24).
const configuredHours = Number(process.env.UNASSIGN_LIMIT_HOURS);
const UNASSIGN_LIMIT_HOURS = configuredHours > 0 ? configuredHours : 24;
const UNASSIGN_LIMIT_MINUTES = Math.round(UNASSIGN_LIMIT_HOURS * 60);

// SQL pieces. Times are measured inside the database, so the time zone never matters.
const UNASSIGN_LEFT_SQL = `GREATEST(0, ${UNASSIGN_LIMIT_MINUTES} - TIMESTAMPDIFF(MINUTE, COALESCE(tickets.assigned_at, tickets.updated_at), NOW())) AS unassign_minutes_left`;

const AUTO_CLOSE_LEFT_SQL = `CASE WHEN tickets.status = 'Resolved' AND tickets.resolved_at IS NOT NULL
        THEN GREATEST(0, ${AUTO_CLOSE_MINUTES} - TIMESTAMPDIFF(MINUTE, tickets.resolved_at, NOW()))
        ELSE NULL END AS auto_close_minutes_left`;

// Submit a new ticket (End User)
router.post('/', verifyToken, async (req, res) => {
    const { subject, description, category } = req.body;
    const submittedBy = req.user.id;

    if (
        typeof subject !== 'string' || typeof description !== 'string' || typeof category !== 'string' ||
        !subject.trim() || !description.trim() || !category.trim()
    ) {
        return res.status(400).json({ message: 'Subject, description, and category are required.' });
    }

    if (subject.trim().length > 150 || category.trim().length > 50 || description.length > 5000) {
        return res.status(400).json({ message: 'Subject (max 150), category (max 50), or description (max 5000) is too long.' });
    }

    try {
        const [result] = await db.query(
            `INSERT INTO tickets (subject, description, category, submitted_by)
             VALUES (?, ?, ?, ?)`,
            [subject.trim(), description.trim(), category.trim(), submittedBy]
        );

        logAction(req, 'TICKET_CREATED', `Ticket #${result.insertId}: ${subject.trim()} (${category.trim()})`);

        // Email receipt to the requester (email only, no bell entry)
        emailUser(req.user.id, result.insertId, 'TICKET_RECEIVED', 'We received your ticket. A technician will review it soon.');

        // Tell the active technicians that a new ticket is waiting
        notifyTechnicians(
            result.insertId,
            'TICKET_CREATED',
            `New ticket submitted by ${req.user.username} (${category.trim()})`,
            req.user.id
        );

        res.status(201).json({ message: 'Ticket submitted successfully.', ticketId: result.insertId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Something went wrong. Please try again.' });
    }
});

// Get tickets submitted by the logged-in user (End User). Newest first.
router.get('/my-tickets', verifyToken, async (req, res) => {
    const userId = req.user.id;

    try {
        const [rows] = await db.query(
            `SELECT tickets.*, ${AUTO_CLOSE_LEFT_SQL}
             FROM tickets
             WHERE tickets.submitted_by = ?
             ORDER BY tickets.created_at DESC, tickets.id DESC`,
            [userId]
        );
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Something went wrong. Please try again.' });
    }
});

// Get ALL tickets (Technician and Admin can read; Admin is read-only)
router.get('/', verifyToken, async (req, res) => {
    if (req.user.role !== 'technician' && req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Access denied.' });
    }

    try {
        const [rows] = await db.query(
            `SELECT tickets.*,
                    users.full_name AS submitted_by_name,
                    users.employee_id AS submitted_by_employee_id,
                    users.email AS submitted_by_email,
                    ${UNASSIGN_LEFT_SQL},
                    ${AUTO_CLOSE_LEFT_SQL}
             FROM tickets
             JOIN users ON tickets.submitted_by = users.id
             ORDER BY tickets.created_at DESC, tickets.id DESC`
        );
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Something went wrong. Please try again.' });
    }
});

// Get single ticket by ID (for Ticket Detail view)
router.get('/:id', verifyToken, async (req, res) => {
    const ticketId = req.params.id;

    try {
        const [rows] = await db.query(
            `SELECT tickets.*,
                    users.full_name AS submitted_by_name,
                    users.employee_id AS submitted_by_employee_id,
                    users.email AS submitted_by_email,
                    ${UNASSIGN_LEFT_SQL},
                    ${AUTO_CLOSE_LEFT_SQL}
             FROM tickets
             JOIN users ON tickets.submitted_by = users.id
             WHERE tickets.id = ?`,
            [ticketId]
        );

        if (rows.length === 0) {
            return res.status(404).json({ message: 'Ticket not found.' });
        }

        const ticket = rows[0];

        if (req.user.role === 'end_user' && ticket.submitted_by !== req.user.id) {
            return res.status(404).json({ message: 'Ticket not found.' });
        }

        res.json(ticket);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Something went wrong. Please try again.' });
    }
});

// The requester says a Resolved ticket is NOT fixed (End User only, own ticket, status Resolved).
router.post('/:id/reopen', verifyToken, async (req, res) => {
    if (req.user.role !== 'end_user') {
        return res.status(403).json({ message: 'Only the requester can reopen a ticket.' });
    }

    const { reason } = req.body;
    if (typeof reason !== 'string' || reason.trim().length < 3 || reason.trim().length > 500) {
        return res.status(400).json({ message: 'Please tell us what is still not working (3 to 500 characters).' });
    }

    try {
        const [rows] = await db.query('SELECT * FROM tickets WHERE id = ?', [req.params.id]);

        // Someone else's ticket looks the same as a missing one
        if (rows.length === 0 || rows[0].submitted_by !== req.user.id) {
            return res.status(404).json({ message: 'Ticket not found.' });
        }

        const ticket = rows[0];

        if (ticket.status !== 'Resolved') {
            return res.status(400).json({
                message: ticket.status === 'Closed'
                    ? 'This ticket is already closed. Please submit a new ticket.'
                    : 'Only a resolved ticket can be reopened.',
            });
        }

        // Back to the same technician. If that technician is gone or inactive, back to the queue.
        let technicianActive = false;
        if (ticket.assigned_to) {
            const [techRows] = await db.query('SELECT is_active FROM users WHERE id = ?', [ticket.assigned_to]);
            technicianActive = techRows.length > 0 && !!techRows[0].is_active;
        }

        const updateSql = technicianActive
            ? "UPDATE tickets SET status = 'In Progress', resolved_at = NULL WHERE id = ? AND status = 'Resolved'"
            : "UPDATE tickets SET status = 'Pending Review', assigned_to = NULL, assigned_at = NULL, resolved_at = NULL WHERE id = ? AND status = 'Resolved'";

        // "AND status = 'Resolved'" protects against the ticket closing at the same moment
        const [result] = await db.query(updateSql, [ticket.id]);

        if (result.affectedRows === 0) {
            return res.status(400).json({ message: 'This ticket is already closed. Please submit a new ticket.' });
        }

        await db.query(
            'INSERT INTO comments (ticket_id, user_id, message, is_internal) VALUES (?, ?, ?, FALSE)',
            [ticket.id, req.user.id, `Reopened by the requester: ${reason.trim()}`]
        );

        // The reason text is NOT logged, only the fact that it happened
        logAction(req, 'TICKET_REOPENED', `Ticket #${ticket.id} reopened by the requester`);

        const alert = 'The requester says the problem is not fixed. The ticket was reopened.';
        if (technicianActive) {
            notifyUser(ticket.assigned_to, ticket.id, 'TICKET_REOPENED', alert);
        } else {
            notifyTechnicians(ticket.id, 'TICKET_REOPENED', alert, null);
        }

        res.json({ message: 'Ticket reopened. The technician has been notified.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Something went wrong. Please try again.' });
    }
});

// Update ticket (priority, status, assignment) - Technicians ONLY.
// Admins are read-only on tickets (separation of duties).
router.patch('/:id', verifyToken, async (req, res) => {
    if (req.user.role !== 'technician') {
        return res.status(403).json({ message: 'Only technicians can update tickets.' });
    }

    const ticketId = req.params.id;
    const { priority, status, assignToMe, unassign } = req.body;

    if (priority !== undefined && !VALID_PRIORITIES.includes(priority)) {
        return res.status(400).json({ message: 'Invalid priority.' });
    }
    if (status !== undefined && !VALID_STATUSES.includes(status)) {
        return res.status(400).json({ message: 'Invalid status.' });
    }
    if (status === 'Closed') {
        return res.status(400).json({
            message: `Tickets close automatically ${AUTO_CLOSE_AFTER_DAYS} day(s) after they are resolved. Technicians cannot close tickets manually.`,
        });
    }

    try {
        const [existingRows] = await db.query(
            `SELECT tickets.*,
                    TIMESTAMPDIFF(MINUTE, COALESCE(tickets.assigned_at, tickets.updated_at), NOW()) AS assigned_minutes
             FROM tickets
             WHERE tickets.id = ?`,
            [ticketId]
        );

        if (existingRows.length === 0) {
            return res.status(404).json({ message: 'Ticket not found.' });
        }

        const ticket = existingRows[0];

        if (ticket.status === 'Closed') {
            return res.status(400).json({ message: 'Closed tickets are final and can no longer be changed.' });
        }

        // A technician must attach proof (a screenshot) before marking a ticket Resolved.
        if (status === 'Resolved' && ticket.status !== 'Resolved') {
            const [proofRows] = await db.query(
                'SELECT COUNT(*) AS total FROM attachments WHERE ticket_id = ? AND is_proof = TRUE',
                [ticketId]
            );
            if (Number(proofRows[0].total) === 0) {
                return res.status(400).json({
                    message: 'Please upload at least one proof (screenshot) before marking this ticket as Resolved.',
                });
            }
        }

        // Ownership enforcement applies ONLY to status, assignToMe, and unassign.
        // Priority is a shared TRIAGE decision: any technician can set it.
        const isChangingStatusOrAssignment = status !== undefined || assignToMe === true || unassign === true;

        if (isChangingStatusOrAssignment) {
            const isUnassigned = ticket.assigned_to === null;
            const isAssignedToMe = ticket.assigned_to === req.user.id;

            if (!isUnassigned && !isAssignedToMe) {
                return res.status(403).json({ message: 'You can only update the status or assignment of tickets assigned to you.' });
            }
        }

        const fieldsToUpdate = [];
        const values = [];

        // The status this request will result in (undefined = unchanged)
        let newStatus = status;

        if (priority !== undefined) {
            fieldsToUpdate.push('priority = ?');
            values.push(priority);
        }

        if (assignToMe === true) {
            fieldsToUpdate.push('assigned_to = ?');
            values.push(req.user.id);
            // Response-time clock stops when a technician takes ownership
            fieldsToUpdate.push('assigned_at = COALESCE(assigned_at, NOW())');
            if (newStatus === undefined) {
                newStatus = 'Assigned';
            }
        }

        if (unassign === true) {
            if (ticket.status !== 'Assigned') {
                return res.status(400).json({ message: 'Cannot unassign a ticket that is already In Progress or further.' });
            }
            if (Number(ticket.assigned_minutes) > UNASSIGN_LIMIT_MINUTES) {
                return res.status(400).json({
                    message: `You can no longer return this ticket to the queue. It has been assigned to you for more than ${UNASSIGN_LIMIT_HOURS} hours.`,
                });
            }
            fieldsToUpdate.push('assigned_to = ?');
            values.push(null);
            // Back in the queue, so the response-time clock is cleared
            fieldsToUpdate.push('assigned_at = NULL');
            newStatus = 'Pending Review';
        }

        if (newStatus !== undefined) {
            fieldsToUpdate.push('status = ?');
            values.push(newStatus);

            if (newStatus === 'Resolved') {
                // Keep the time it became Resolved. The auto-close clock starts here.
                fieldsToUpdate.push('resolved_at = COALESCE(resolved_at, NOW())');
            } else if (ticket.resolved_at) {
                // The ticket was reopened
                fieldsToUpdate.push('resolved_at = NULL');
            }
        }

        if (fieldsToUpdate.length === 0) {
            return res.status(400).json({ message: 'No fields to update.' });
        }

        values.push(ticketId);

        await db.query(
            `UPDATE tickets SET ${fieldsToUpdate.join(', ')} WHERE id = ?`,
            values
        );

        // Audit trail: only log what actually changed
        const ref = `Ticket #${ticketId}`;
        if (priority !== undefined && priority !== ticket.priority) {
            logAction(req, 'PRIORITY_CHANGED', `${ref}: ${ticket.priority || 'None'} -> ${priority}`);
        }
        if (status !== undefined && status !== ticket.status) {
            logAction(req, 'STATUS_CHANGED', `${ref}: ${ticket.status} -> ${status}`);
        }
        if (assignToMe === true) {
            logAction(req, 'TICKET_ASSIGNED', `${ref} assigned to ${req.user.username}`);
        }
        if (unassign === true) {
            logAction(req, 'TICKET_UNASSIGNED', `${ref} returned to the queue`);
        }

        // Notifications: the requester is told about progress.
        // Priority changes are NOT announced (End Users cannot see priority).
        if (status !== undefined && status !== ticket.status) {
            const text = status === 'Resolved'
                ? `Your ticket was marked as Resolved. It will close automatically in ${AUTO_CLOSE_AFTER_DAYS} day(s) unless you tell us it is not fixed.`
                : `Your ticket status changed: ${ticket.status} -> ${status}.`;
            notifyUser(ticket.submitted_by, ticket.id, 'STATUS_CHANGED', text);
        }
        if (assignToMe === true) {
            notifyUser(ticket.submitted_by, ticket.id, 'TICKET_ASSIGNED', `Your ticket was assigned to ${req.user.username}.`);
        }

        res.json({ message: 'Ticket updated successfully.' });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Something went wrong. Please try again.' });
    }
});

module.exports = router;