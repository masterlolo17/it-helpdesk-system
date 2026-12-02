const express = require('express');
const router = express.Router();
const db = require('../config/db');
const verifyToken = require('../middleware/authMiddleware');
const requireAdmin = require('../middleware/requireAdmin');
const { logAction } = require('../utils/auditLogger');
const { remindTechnicians } = require('../utils/notifier');

// A ticket is "overdue" when it has waited this long (hours) without a technician.
// Change it with REMIND_AFTER_HOURS in .env (default 24).
const configuredHours = Number(process.env.REMIND_AFTER_HOURS);
const REMIND_AFTER_HOURS = configuredHours > 0 ? configuredHours : 24;
const REMIND_AFTER_MINUTES = Math.round(REMIND_AFTER_HOURS * 60);

// The same ticket cannot be reminded again for this long (stops spamming)
const COOLDOWN_MINUTES = 60;
const MAX_TICKETS_PER_REMINDER = 20;

// Unassigned tickets with Medium, High, or Critical priority that waited too long.
// Times are measured inside the database, so the time zone never matters.
const OVERDUE_SQL = `
    SELECT t.id, t.subject, t.priority, t.created_at, t.last_reminded_at,
           TIMESTAMPDIFF(MINUTE, t.created_at, NOW()) AS waiting_minutes,
           CASE WHEN t.last_reminded_at IS NULL THEN NULL
                ELSE TIMESTAMPDIFF(MINUTE, t.last_reminded_at, NOW()) END AS reminded_minutes_ago
    FROM tickets t
    WHERE t.status = 'Pending Review'
      AND t.assigned_to IS NULL
      AND t.priority IN ('Medium', 'High', 'Critical')
      AND TIMESTAMPDIFF(MINUTE, t.created_at, NOW()) >= ${REMIND_AFTER_MINUTES}
`;

function canRemind(row) {
    return row.reminded_minutes_ago === null || Number(row.reminded_minutes_ago) >= COOLDOWN_MINUTES;
}

// List the tickets that are overdue (Admin only)
router.get('/overdue', verifyToken, requireAdmin, async (req, res) => {
    try {
        const [rows] = await db.query(
            `${OVERDUE_SQL} ORDER BY FIELD(t.priority, 'Critical', 'High', 'Medium'), t.created_at ASC`
        );

        res.json({
            afterHours: REMIND_AFTER_HOURS,
            cooldownMinutes: COOLDOWN_MINUTES,
            tickets: rows.map((r) => ({
                id: r.id,
                subject: r.subject,
                priority: r.priority,
                createdAt: r.created_at,
                waitingMinutes: Number(r.waiting_minutes),
                lastRemindedAt: r.last_reminded_at,
                remindedMinutesAgo: r.reminded_minutes_ago === null ? null : Number(r.reminded_minutes_ago),
                canRemind: canRemind(r),
            })),
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Something went wrong. Please try again.' });
    }
});

// Send a reminder about the selected tickets to ALL active technicians (Admin only)
router.post('/send', verifyToken, requireAdmin, async (req, res) => {
    const { ticketIds } = req.body;

    if (!Array.isArray(ticketIds) || ticketIds.length === 0 || ticketIds.length > MAX_TICKETS_PER_REMINDER) {
        return res.status(400).json({ message: `Select between 1 and ${MAX_TICKETS_PER_REMINDER} tickets.` });
    }

    const ids = [...new Set(ticketIds.map(Number))].filter((n) => Number.isInteger(n) && n > 0);
    if (ids.length === 0) {
        return res.status(400).json({ message: 'Invalid ticket selection.' });
    }

    try {
        // The server decides what may be reminded; the browser's list is not trusted
        const [overdue] = await db.query(`${OVERDUE_SQL} AND t.id IN (?)`, [ids]);
        const allowed = overdue.filter(canRemind);

        if (allowed.length === 0) {
            return res.status(400).json({
                message: 'None of the selected tickets can be reminded right now. They may already be assigned, not overdue yet, or reminded within the last hour.',
            });
        }

        const technicianCount = await remindTechnicians(allowed, req.user.username);

        if (technicianCount === 0) {
            return res.status(400).json({ message: 'There are no active technicians to notify.' });
        }

        await db.query('UPDATE tickets SET last_reminded_at = NOW() WHERE id IN (?)', [allowed.map((r) => r.id)]);

        logAction(
            req,
            'REMINDER_SENT',
            `Tickets ${allowed.map((r) => '#' + r.id).join(', ')} reminded to ${technicianCount} technician(s)`
        );

        res.json({
            message: 'Reminder sent to the technicians.',
            reminded: allowed.length,
            skipped: ids.length - allowed.length,
            technicians: technicianCount,
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Something went wrong. Please try again.' });
    }
});

module.exports = router;