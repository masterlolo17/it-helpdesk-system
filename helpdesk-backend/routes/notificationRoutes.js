const express = require('express');
const router = express.Router();
const db = require('../config/db');
const verifyToken = require('../middleware/authMiddleware');

// Get MY notifications: newest first, last 30, plus the unread count
router.get('/', verifyToken, async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT id, ticket_id, type, message, is_read, created_at
             FROM notifications
             WHERE user_id = ?
             ORDER BY id DESC
             LIMIT 30`,
            [req.user.id]
        );

        const [countRows] = await db.query(
            'SELECT COUNT(*) AS unread FROM notifications WHERE user_id = ? AND is_read = FALSE',
            [req.user.id]
        );

        res.json({ unreadCount: countRows[0].unread, notifications: rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Something went wrong. Please try again.' });
    }
});

// Mark ALL of my notifications as read
router.patch('/read-all', verifyToken, async (req, res) => {
    try {
        await db.query('UPDATE notifications SET is_read = TRUE WHERE user_id = ?', [req.user.id]);
        res.json({ message: 'All notifications marked as read.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Something went wrong. Please try again.' });
    }
});

// Mark ONE of my notifications as read (you can only touch your own)
router.patch('/:id/read', verifyToken, async (req, res) => {
    try {
        const [result] = await db.query(
            'UPDATE notifications SET is_read = TRUE WHERE id = ? AND user_id = ?',
            [req.params.id, req.user.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Notification not found.' });
        }

        res.json({ message: 'Notification marked as read.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Something went wrong. Please try again.' });
    }
});

module.exports = router;