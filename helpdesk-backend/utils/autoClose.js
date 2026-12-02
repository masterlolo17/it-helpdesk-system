const db = require('../config/db');
const { logAction } = require('./auditLogger');
const { notifyUser } = require('./notifier');

// A Resolved ticket closes by itself after this many days (AUTO_CLOSE_AFTER_DAYS in .env).
const configuredDays = Number(process.env.AUTO_CLOSE_AFTER_DAYS);
const AUTO_CLOSE_AFTER_DAYS = configuredDays > 0 ? configuredDays : 3;
const AUTO_CLOSE_MINUTES = Math.max(1, Math.round(AUTO_CLOSE_AFTER_DAYS * 24 * 60));

const CHECK_EVERY_MS = 60 * 1000; // look for tickets to close once a minute

let running = false;

async function closeResolvedTickets() {
    if (running) return;
    running = true;

    try {
        // The time is measured inside the database, so the time zone never matters
        const [rows] = await db.query(
            `SELECT id, submitted_by
             FROM tickets
             WHERE status = 'Resolved'
               AND resolved_at IS NOT NULL
               AND TIMESTAMPDIFF(MINUTE, resolved_at, NOW()) >= ?`,
            [AUTO_CLOSE_MINUTES]
        );

        for (const t of rows) {
            // The extra "status = 'Resolved'" stops a ticket that was just reopened from being closed
            const [result] = await db.query(
                "UPDATE tickets SET status = 'Closed' WHERE id = ? AND status = 'Resolved'",
                [t.id]
            );

            if (result.affectedRows === 1) {
                logAction(
                    {},
                    'TICKET_AUTO_CLOSED',
                    `Ticket #${t.id} closed automatically after ${AUTO_CLOSE_AFTER_DAYS} day(s) as Resolved`,
                    { id: null, username: 'system', role: 'system' }
                );

                notifyUser(
                    t.submitted_by,
                    t.id,
                    'STATUS_CHANGED',
                    `Your ticket was closed automatically after ${AUTO_CLOSE_AFTER_DAYS} day(s). If the problem comes back, please submit a new ticket.`
                );
            }
        }
    } catch (err) {
        console.error('Auto-close failed:', err.message);
    } finally {
        running = false;
    }
}

function startAutoClose() {
    setTimeout(closeResolvedTickets, 5000); // first check shortly after the server starts
    setInterval(closeResolvedTickets, CHECK_EVERY_MS);
    console.log(`Auto-close: Resolved tickets close after ${AUTO_CLOSE_AFTER_DAYS} day(s).`);
}

module.exports = { startAutoClose, AUTO_CLOSE_AFTER_DAYS, AUTO_CLOSE_MINUTES };