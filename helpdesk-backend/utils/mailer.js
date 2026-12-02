const nodemailer = require('nodemailer');

const mailEnabled = String(process.env.MAIL_ENABLED).toLowerCase() === 'true';

let transporter = null;

if (mailEnabled) {
    transporter = nodemailer.createTransport({
        host: process.env.MAIL_HOST,
        port: Number(process.env.MAIL_PORT) || 25,
        secure: String(process.env.MAIL_SECURE).toLowerCase() === 'true',
        // Only log in when a username is set (Mailpit needs none, Gmail does)
        auth: process.env.MAIL_USER
            ? { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS }
            : undefined,
        // Do not let a dead mail server hold up the app for long
        connectionTimeout: 5000,
        greetingTimeout: 5000,
        socketTimeout: 10000,
    });
}

// Keep user-provided text from breaking the HTML of an email
function escapeHtml(text) {
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

// Sends ONE email. It never throws: a mail problem must never break a ticket.
// Returns true if the mail server accepted it, otherwise false.
async function sendMail({ to, subject, text, html }) {
    if (!mailEnabled || !to) return false;

    try {
        await transporter.sendMail({
            from: process.env.MAIL_FROM,
            to,
            subject: String(subject).replace(/[\r\n]+/g, ' ').slice(0, 150),
            text,
            html,
        });
        return true;
    } catch (err) {
        console.error('Email failed:', err.message);
        return false;
    }
}

module.exports = { sendMail, escapeHtml, mailEnabled };