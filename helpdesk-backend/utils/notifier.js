const db = require('../config/db');
const { sendMail, escapeHtml, mailEnabled } = require('./mailer');

// Notification types that are ALSO sent by email.
// TICKET_RECEIVED is email-only (a receipt for the requester, no bell entry).
// To email every public reply too, add 'COMMENT_POSTED' to this list.
const EMAIL_TYPES = ['TICKET_CREATED', 'TICKET_RECEIVED', 'TICKET_ASSIGNED', 'STATUS_CHANGED', 'TICKET_REOPENED'];

const SUBJECT_PREFIX = '[IT Help Desk]';

const PRIORITY_COLORS = { Critical: '#b91c1c', High: '#c2410c', Medium: '#a16207' };

// One line only, limited length
function clean(text) {
    return String(text).replace(/[\r\n\t]+/g, ' ').slice(0, 255);
}

// Ticket number as shown in the app, for example INC-2026-12
function ticketRef(ticket) {
    return `INC-${new Date(ticket.created_at).getFullYear()}-${ticket.id}`;
}

// Minutes to short text, for example "2 d 3 h", "26 h", "45 min"
function formatWaiting(minutes) {
    const m = Math.max(0, Math.round(Number(minutes) || 0));
    const days = Math.floor(m / 1440);
    const hours = Math.floor((m % 1440) / 60);
    if (days > 0) return `${days} d ${hours} h`;
    if (hours > 0) return `${hours} h`;
    return `${m} min`;
}

function buildSubject(type, ref, ticket) {
    switch (type) {
        case 'TICKET_CREATED':
            return `${SUBJECT_PREFIX} New ticket ${ref}: ${ticket.subject}`;
        case 'TICKET_RECEIVED':
            return `${SUBJECT_PREFIX} We received your ticket ${ref}`;
        case 'TICKET_ASSIGNED':
            return `${SUBJECT_PREFIX} Ticket ${ref} was assigned`;
        case 'STATUS_CHANGED':
            return `${SUBJECT_PREFIX} Ticket ${ref} is now ${ticket.status}`;
        default:
            return `${SUBJECT_PREFIX} Update on ticket ${ref}`;
    }
}

function buildText(name, ref, ticket, message) {
    const lines = [
        `Hello ${name},`,
        '',
        message,
        '',
        `Ticket:  ${ref}`,
        `Subject: ${ticket.subject}`,
        `Status:  ${ticket.status}`,
    ];

    if (process.env.APP_URL) {
        lines.push('', `Open the IT Help Desk: ${process.env.APP_URL}`);
    }

    lines.push('', 'This is an automated message. Please do not reply to it.');
    return lines.join('\n');
}

function buildHtml(name, ref, ticket, message) {
    const appUrl = process.env.APP_URL;
    const cell = 'padding:6px 0;';
    const label = `${cell} color:#6b7280; width:90px;`;

    return `
<div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #1f2937;">
  <h2 style="color:#4338ca; margin-bottom:4px;">IT Help Desk</h2>
  <p>Hello ${escapeHtml(name)},</p>
  <p>${escapeHtml(message)}</p>
  <table style="border-collapse: collapse; width: 100%; margin: 16px 0;">
    <tr><td style="${label}">Ticket</td><td style="${cell}"><b>${escapeHtml(ref)}</b></td></tr>
    <tr><td style="${label}">Subject</td><td style="${cell}">${escapeHtml(ticket.subject)}</td></tr>
    <tr><td style="${label}">Status</td><td style="${cell}">${escapeHtml(ticket.status)}</td></tr>
  </table>
  ${appUrl ? `<p><a href="${escapeHtml(appUrl)}">Open the IT Help Desk</a></p>` : ''}
  <p style="color:#6b7280; font-size:12px;">This is an automated message. Please do not reply to it.</p>
</div>`;
}

// Looks up the user and the ticket, then sends the email.
// It never throws, and callers do not wait for it.
async function emailAbout(userId, ticketId, type, message) {
    if (!mailEnabled || !EMAIL_TYPES.includes(type) || !userId || !ticketId) return;

    try {
        const userResult = await db.query(
            'SELECT full_name, email, is_active FROM users WHERE id = ?',
            [userId]
        );
        const ticketResult = await db.query(
            'SELECT id, subject, status, created_at FROM tickets WHERE id = ?',
            [ticketId]
        );

        const user = userResult[0][0];
        const ticket = ticketResult[0][0];

        // No email address, inactive account, or missing ticket: skip quietly
        if (!user || !ticket || !user.is_active || !user.email) return;

        const ref = ticketRef(ticket);

        await sendMail({
            to: user.email,
            subject: buildSubject(type, ref, ticket),
            text: buildText(user.full_name, ref, ticket, message),
            html: buildHtml(user.full_name, ref, ticket, message),
        });
    } catch (err) {
        console.error('Email notification failed:', err.message);
    }
}

// Notify ONE user: a bell entry, plus an email for the types in EMAIL_TYPES.
// A failure here must never break the request.
async function notifyUser(userId, ticketId, type, message) {
    if (!userId) return;

    try {
        await db.query(
            'INSERT INTO notifications (user_id, ticket_id, type, message) VALUES (?, ?, ?, ?)',
            [userId, ticketId, type, clean(message)]
        );
    } catch (err) {
        console.error('Notification failed:', err.message);
    }

    emailAbout(userId, ticketId, type, message); // runs in the background on purpose
}

// Notify every ACTIVE technician (used for new tickets).
async function notifyTechnicians(ticketId, type, message, excludeUserId) {
    try {
        const [techs] = await db.query(
            "SELECT id FROM users WHERE role = 'technician' AND is_active = TRUE"
        );

        const targets = techs.filter((t) => t.id !== excludeUserId);
        if (targets.length === 0) return;

        const rows = targets.map((t) => [t.id, ticketId, type, clean(message)]);

        await db.query(
            'INSERT INTO notifications (user_id, ticket_id, type, message) VALUES ?',
            [rows]
        );

        targets.forEach((t) => emailAbout(t.id, ticketId, type, message));
    } catch (err) {
        console.error('Notification failed:', err.message);
    }
}

// ---------- Administrator reminder: tickets still waiting for a technician ----------

function buildReminderText(name, tickets, adminName) {
    const lines = [
        `Hello ${name},`,
        '',
        `${adminName} (Administrator) is reminding the technicians that these tickets are still waiting for someone to take them:`,
        '',
        ...tickets.map((t) => `- ${t.ref} | ${t.priority} | waiting ${formatWaiting(t.waiting_minutes)} | ${t.subject}`),
    ];

    if (process.env.APP_URL) {
        lines.push('', `Open the IT Help Desk: ${process.env.APP_URL}`);
    }

    lines.push('', 'This is an automated message. Please do not reply to it.');
    return lines.join('\n');
}

function buildReminderHtml(name, tickets, adminName) {
    const appUrl = process.env.APP_URL;
    const cell = 'padding:6px 8px; border-bottom:1px solid #e5e7eb;';

    const rows = tickets
        .map(
            (t) => `
    <tr>
      <td style="${cell}"><b>${escapeHtml(t.ref)}</b></td>
      <td style="${cell}">${escapeHtml(t.subject)}</td>
      <td style="${cell} color:${PRIORITY_COLORS[t.priority] || '#374151'};"><b>${escapeHtml(t.priority)}</b></td>
      <td style="${cell}">${escapeHtml(formatWaiting(t.waiting_minutes))}</td>
    </tr>`
        )
        .join('');

    return `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1f2937;">
  <h2 style="color:#4338ca; margin-bottom:4px;">IT Help Desk</h2>
  <p>Hello ${escapeHtml(name)},</p>
  <p>${escapeHtml(adminName)} (Administrator) is reminding the technicians that these tickets are still waiting for someone to take them:</p>
  <table style="border-collapse: collapse; width: 100%; margin: 16px 0; font-size: 14px;">
    <tr style="text-align:left; color:#6b7280;">
      <th style="${cell}">Ticket</th><th style="${cell}">Subject</th><th style="${cell}">Priority</th><th style="${cell}">Waiting</th>
    </tr>
    ${rows}
  </table>
  ${appUrl ? `<p><a href="${escapeHtml(appUrl)}">Open the IT Help Desk</a></p>` : ''}
  <p style="color:#6b7280; font-size:12px;">This is an automated message. Please do not reply to it.</p>
</div>`;
}

// Sends ONE reminder to every active technician: a bell entry and ONE email that
// lists all the given tickets. Returns the number of technicians reminded.
// tickets: rows with id, subject, priority, created_at, waiting_minutes
async function remindTechnicians(tickets, adminName) {
    const [techs] = await db.query(
        "SELECT id, full_name, email FROM users WHERE role = 'technician' AND is_active = TRUE"
    );

    if (techs.length === 0 || tickets.length === 0) return 0;

    const items = tickets.map((t) => ({ ...t, ref: ticketRef(t) }));

    const bellText =
        items.length === 1
            ? `Reminder: ${items[0].ref} (${items[0].priority}) is waiting for a technician.`
            : `Reminder: ${items.length} tickets are waiting for a technician.`;
    const bellTicketId = items.length === 1 ? items[0].id : null;

    try {
        await db.query(
            'INSERT INTO notifications (user_id, ticket_id, type, message) VALUES ?',
            [techs.map((t) => [t.id, bellTicketId, 'REMINDER', clean(bellText)])]
        );
    } catch (err) {
        console.error('Reminder notification failed:', err.message);
    }

    if (mailEnabled) {
        const subject = `${SUBJECT_PREFIX} Reminder: ${items.length} ticket(s) waiting for a technician`;

        techs
            .filter((t) => t.email)
            .forEach((t) => {
                sendMail({
                    to: t.email,
                    subject,
                    text: buildReminderText(t.full_name, items, adminName),
                    html: buildReminderHtml(t.full_name, items, adminName),
                });
            });
    }

    return techs.length;
}

module.exports = { notifyUser, notifyTechnicians, emailUser: emailAbout, remindTechnicians };