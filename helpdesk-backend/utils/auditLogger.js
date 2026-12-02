const fs = require('fs');
const path = require('path');
const db = require('../config/db');

const LOG_DIR = path.join(__dirname, '..', 'logs');
const LOG_FILE = path.join(LOG_DIR, 'audit.log');

if (!fs.existsSync(LOG_DIR)) {
    fs.mkdirSync(LOG_DIR);
}

// Make text safe for the log: one line only, limited length
function clean(value, max) {
    if (value === undefined || value === null) return null;
    return String(value).replace(/[\r\n\t]+/g, ' ').slice(0, max);
}

// IP address of the device that sent the request
function getIp(req) {
    const raw = req.ip || (req.socket && req.socket.remoteAddress) || '';
    return clean(raw.replace('::ffff:', ''), 45) || null;
}

// Usage: logAction(req, 'ACTION_NAME', 'short details', optionalActor)
// actor = { id, username, role }. If not given, the logged-in user (req.user) is used.
// NEVER put passwords or tokens in details.
async function logAction(req, action, details, actor) {
    const who = actor || req.user || {};

    const entry = {
        userId: who.id || null,
        username: clean(who.username, 50),
        role: clean(who.role, 20),
        action: clean(action, 50),
        details: clean(details, 255),
        ip: getIp(req),
    };

    // 1) Database copy (shown in the Admin dashboard)
    try {
        await db.query(
            `INSERT INTO audit_logs (user_id, username, role, action, details, ip_address)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [entry.userId, entry.username, entry.role, entry.action, entry.details, entry.ip]
        );
    } catch (err) {
        console.error('Audit log (database) failed:', err.message);
    }

    // 2) File copy (readable on the server without the app)
    const line = `${new Date().toISOString()} | ${entry.ip || '-'} | ${entry.username || '-'} (${entry.role || '-'}) | ${entry.action} | ${entry.details || ''}\n`;
    fs.appendFile(LOG_FILE, line, (err) => {
        if (err) console.error('Audit log (file) failed:', err.message);
    });
}

module.exports = { logAction };