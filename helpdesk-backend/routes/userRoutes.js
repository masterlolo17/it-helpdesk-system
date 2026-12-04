const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const db = require('../config/db');
const verifyToken = require('../middleware/authMiddleware');
const requireAdmin = require('../middleware/requireAdmin');
const { logAction } = require('../utils/auditLogger');
const { getPasswordError } = require('../utils/passwordPolicy');

const VALID_ROLES = ['end_user', 'technician', 'admin'];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Returns the cleaned email (trimmed, lowercase), or null if it is not valid
function cleanEmail(value) {
    if (typeof value !== 'string') return null;
    const email = value.trim().toLowerCase();
    if (email.length > 100 || !EMAIL_PATTERN.test(email)) return null;
    return email;
}

// Friendly message for a duplicate-key database error
function duplicateMessage(err) {
    const match = /for key '([^']+)'/.exec(String(err.sqlMessage || ''));
    const key = match ? match[1] : '';
    if (key.includes('uq_users_email')) return 'Email already exists.';
    if (key.includes('employee_id')) return 'Employee ID already exists.';
    if (key.includes('username')) return 'Username already exists.';
    return 'Username, Employee ID, or Email already exists.';
}

async function findUser(id) {
    const [rows] = await db.query('SELECT * FROM users WHERE id = ?', [id]);
    return rows[0] || null;
}

// When a technician is deactivated (or stops being a technician), their open
// tickets go back to the queue so nothing is stuck on an account that cannot
// work. Resolved/Closed tickets keep their assignee as history.
async function releaseOpenTickets(technicianId) {
    const [result] = await db.query(
        `UPDATE tickets SET assigned_to = NULL, assigned_at = NULL, status = 'Pending Review'
         WHERE assigned_to = ? AND status IN ('Assigned', 'In Progress')`,
        [technicianId]
    );
    return result.affectedRows;
}

// Get all users (Admin only)
router.get('/', verifyToken, requireAdmin, async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT id, full_name, username, employee_id, email, role, must_change_password, is_active, created_at
             FROM users ORDER BY created_at DESC`
        );
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Something went wrong. Please try again.' });
    }
});

// Get active technicians only (Technician + Admin can access)
router.get('/technicians', verifyToken, async (req, res) => {
    if (req.user.role !== 'technician' && req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Access denied.' });
    }

    try {
        const [rows] = await db.query(
            "SELECT id, full_name FROM users WHERE role = 'technician' AND is_active = TRUE"
        );
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Something went wrong. Please try again.' });
    }
});

// Create new user (Admin only)
router.post('/', verifyToken, requireAdmin, async (req, res) => {
    const { full_name, username, employee_id, email, temporary_password, role } = req.body;

    if ([full_name, username, employee_id, email, temporary_password, role].some((v) => typeof v !== 'string' || !v.trim())) {
        return res.status(400).json({ message: 'All fields are required.' });
    }

    const cleanedEmail = cleanEmail(email);
    if (!cleanedEmail) {
        return res.status(400).json({ message: 'Please enter a valid email address.' });
    }

    if (!VALID_ROLES.includes(role)) {
        return res.status(400).json({ message: 'Invalid role specified.' });
    }

    const passwordError = getPasswordError(temporary_password);
    if (passwordError) return res.status(400).json({ message: `Temporary ${passwordError[0].toLowerCase()}${passwordError.slice(1)}` });

    try {
        const hashedPassword = await bcrypt.hash(temporary_password, 10);

        const [result] = await db.query(
            `INSERT INTO users (full_name, username, employee_id, email, password_hash, role, must_change_password)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [full_name.trim(), username.trim(), employee_id.trim(), cleanedEmail, hashedPassword, role, true]
        );

        // The temporary password is NEVER logged
        logAction(req, 'USER_CREATED', `Created ${username.trim()} (${role})`);

        res.status(201).json({ message: 'User created successfully.', userId: result.insertId });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ message: duplicateMessage(err) });
        }
        console.error(err);
        res.status(500).json({ message: 'Something went wrong. Please try again.' });
    }
});

// Edit user: full name, employee ID, email, role (Admin only). Username cannot be changed.
router.patch('/:id', verifyToken, requireAdmin, async (req, res) => {
    const targetId = Number(req.params.id);
    const { full_name, employee_id, email, role } = req.body;

    try {
        const target = await findUser(targetId);
        if (!target) {
            return res.status(404).json({ message: 'User not found.' });
        }

        const fields = [];
        const values = [];
        const changes = [];

        if (full_name !== undefined) {
            if (typeof full_name !== 'string' || !full_name.trim() || full_name.trim().length > 100) {
                return res.status(400).json({ message: 'Full name is required (max 100 characters).' });
            }
            fields.push('full_name = ?');
            values.push(full_name.trim());
            if (full_name.trim() !== target.full_name) changes.push('full_name');
        }

        if (employee_id !== undefined) {
            if (typeof employee_id !== 'string' || !employee_id.trim() || employee_id.trim().length > 20) {
                return res.status(400).json({ message: 'Employee ID is required (max 20 characters).' });
            }
            fields.push('employee_id = ?');
            values.push(employee_id.trim());
            if (employee_id.trim() !== target.employee_id) changes.push('employee_id');
        }

        if (email !== undefined) {
            const cleanedEmail = cleanEmail(email);
            if (!cleanedEmail) {
                return res.status(400).json({ message: 'Please enter a valid email address.' });
            }
            fields.push('email = ?');
            values.push(cleanedEmail);
            if (cleanedEmail !== target.email) changes.push('email');
        }

        if (role !== undefined) {
            if (!VALID_ROLES.includes(role)) {
                return res.status(400).json({ message: 'Invalid role specified.' });
            }
            if (targetId === req.user.id && role !== target.role) {
                return res.status(400).json({ message: 'You cannot change your own role.' });
            }
            fields.push('role = ?');
            values.push(role);
            if (role !== target.role) changes.push(`role ${target.role} -> ${role}`);
        }

        if (fields.length === 0) {
            return res.status(400).json({ message: 'No fields to update.' });
        }

        values.push(targetId);
        await db.query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values);

        let releasedTickets = 0;
        if (role !== undefined && target.role === 'technician' && role !== 'technician') {
            releasedTickets = await releaseOpenTickets(targetId);
        }

        if (changes.length > 0) {
            const extra = releasedTickets > 0 ? `; ${releasedTickets} ticket(s) returned to the queue` : '';
            logAction(req, 'USER_UPDATED', `Edited ${target.username}: ${changes.join(', ')}${extra}`);
        }

        res.json({ message: 'User updated successfully.', releasedTickets });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ message: duplicateMessage(err) });
        }
        console.error(err);
        res.status(500).json({ message: 'Something went wrong. Please try again.' });
    }
});

// Reset password: Admin sets a new temporary password (Admin only)
router.post('/:id/reset-password', verifyToken, requireAdmin, async (req, res) => {
    const targetId = Number(req.params.id);
    const { temporary_password } = req.body;

    if (typeof temporary_password !== 'string') {
        return res.status(400).json({ message: 'Temporary password is required.' });
    }
    const passwordError = getPasswordError(temporary_password);
    if (passwordError) return res.status(400).json({ message: `Temporary ${passwordError[0].toLowerCase()}${passwordError.slice(1)}` });

    if (targetId === req.user.id) {
        return res.status(400).json({ message: 'You cannot reset your own password here.' });
    }

    try {
        const target = await findUser(targetId);
        if (!target) {
            return res.status(404).json({ message: 'User not found.' });
        }

        const hashedPassword = await bcrypt.hash(temporary_password, 10);

        // must_change_password = TRUE forces the user to choose their own password at next login
        await db.query(
            'UPDATE users SET password_hash = ?, must_change_password = TRUE WHERE id = ?',
            [hashedPassword, targetId]
        );

        logAction(req, 'PASSWORD_RESET', `Reset password of ${target.username}`);

        res.json({ message: 'Password reset. The user must change it at next login.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Something went wrong. Please try again.' });
    }
});

// Deactivate or reactivate an account (Admin only)
router.patch('/:id/status', verifyToken, requireAdmin, async (req, res) => {
    const targetId = Number(req.params.id);
    const { is_active } = req.body;

    if (typeof is_active !== 'boolean') {
        return res.status(400).json({ message: 'is_active must be true or false.' });
    }

    if (targetId === req.user.id && is_active === false) {
        return res.status(400).json({ message: 'You cannot deactivate your own account.' });
    }

    try {
        const target = await findUser(targetId);
        if (!target) {
            return res.status(404).json({ message: 'User not found.' });
        }

        await db.query('UPDATE users SET is_active = ? WHERE id = ?', [is_active, targetId]);

        let releasedTickets = 0;
        if (!is_active && target.role === 'technician') {
            releasedTickets = await releaseOpenTickets(targetId);
        }

        const extra = releasedTickets > 0 ? ` (${releasedTickets} ticket(s) returned to the queue)` : '';
        logAction(
            req,
            is_active ? 'USER_REACTIVATED' : 'USER_DEACTIVATED',
            `${target.username}${extra}`
        );

        res.json({
            message: is_active ? 'Account reactivated.' : 'Account deactivated.',
            releasedTickets,
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Something went wrong. Please try again.' });
    }
});

module.exports = router;
