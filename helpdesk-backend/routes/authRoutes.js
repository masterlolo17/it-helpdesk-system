const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { logAction } = require('../utils/auditLogger');

const INACTIVE_MESSAGE = 'Your account is inactive. Please contact your Administrator.';

// Two separate login pages: employees (End Users) and IT staff (Technician, Admin)
const PORTAL_ROLES = {
    user: ['end_user'],
    staff: ['technician', 'admin'],
};

router.post('/login', async (req, res) => {
    const { username, password, portal } = req.body;

    if (typeof username !== 'string' || typeof password !== 'string' || !username || !password) {
        return res.status(400).json({ message: 'Username and password are required.' });
    }

    if (typeof portal !== 'string' || !Object.prototype.hasOwnProperty.call(PORTAL_ROLES, portal)) {
        return res.status(400).json({ message: 'Invalid login page.' });
    }

    try {
        const [rows] = await db.query(
            'SELECT * FROM users WHERE username = ?',
            [username]
        );

        if (rows.length === 0) {
            logAction(req, 'LOGIN_FAILED', 'Unknown username', { username });
            return res.status(401).json({ message: 'Invalid username or password.' });
        }

        const user = rows[0];
        const actor = { id: user.id, username: user.username, role: user.role };
        const passwordMatches = await bcrypt.compare(password, user.password_hash);

        if (!passwordMatches) {
            logAction(req, 'LOGIN_FAILED', 'Wrong password', actor);
            return res.status(401).json({ message: 'Invalid username or password.' });
        }

        // Checked AFTER the password, so strangers cannot learn which usernames exist
        if (!user.is_active) {
            logAction(req, 'LOGIN_BLOCKED', 'Account is inactive', actor);
            return res.status(403).json({ message: INACTIVE_MESSAGE });
        }

        // Also checked after the password: the right account on the wrong login page
        if (!PORTAL_ROLES[portal].includes(user.role)) {
            logAction(req, 'LOGIN_WRONG_PORTAL', `A ${user.role} account used the ${portal} login page`, actor);
            return res.status(403).json({
                message: portal === 'staff'
                    ? 'This login page is for IT staff. Employees must use the employee login page.'
                    : 'This account must sign in on the IT staff login page.',
            });
        }

        const token = jwt.sign(
            { id: user.id, role: user.role, username: user.username },
            process.env.JWT_SECRET,
            { expiresIn: '8h' }
        );

        logAction(req, 'LOGIN', `Signed in (${portal === 'staff' ? 'staff' : 'employee'} login)`, actor);

        res.json({
            token,
            user: {
                id: user.id,
                fullName: user.full_name,
                username: user.username,
                role: user.role,
                mustChangePassword: !!user.must_change_password,
            },
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Something went wrong. Please try again.' });
    }
});

router.post('/change-password', async (req, res) => {
    const { username, currentPassword, newPassword } = req.body;

    if (
        typeof username !== 'string' ||
        typeof currentPassword !== 'string' ||
        typeof newPassword !== 'string' ||
        !username || !currentPassword || !newPassword
    ) {
        return res.status(400).json({ message: 'All fields are required.' });
    }

    if (newPassword.length < 8) {
        return res.status(400).json({ message: 'New password must be at least 8 characters.' });
    }

    try {
        const [rows] = await db.query(
            'SELECT * FROM users WHERE username = ?',
            [username]
        );

        if (rows.length === 0) {
            return res.status(401).json({ message: 'Invalid credentials.' });
        }

        const user = rows[0];
        const actor = { id: user.id, username: user.username, role: user.role };
        const currentPasswordMatches = await bcrypt.compare(currentPassword, user.password_hash);

        if (!currentPasswordMatches) {
            logAction(req, 'PASSWORD_CHANGE_FAILED', 'Wrong current password', actor);
            return res.status(401).json({ message: 'Current password is incorrect.' });
        }

        if (!user.is_active) {
            return res.status(403).json({ message: INACTIVE_MESSAGE });
        }

        const newHashedPassword = await bcrypt.hash(newPassword, 10);

        await db.query(
            'UPDATE users SET password_hash = ?, must_change_password = ? WHERE username = ?',
            [newHashedPassword, false, username]
        );

        logAction(req, 'PASSWORD_CHANGED', 'User changed own password', actor);

        res.json({ message: 'Password updated successfully.' });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Something went wrong. Please try again.' });
    }
});

module.exports = router;