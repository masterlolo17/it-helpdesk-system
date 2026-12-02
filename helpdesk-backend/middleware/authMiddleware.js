const jwt = require('jsonwebtoken');
const db = require('../config/db');

async function verifyToken(req, res, next) {
    const authHeader = req.headers['authorization'];

    if (!authHeader) {
        return res.status(401).json({ message: 'No token provided.' });
    }

    const token = authHeader.split(' ')[1];

    let decoded;
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
        return res.status(403).json({ message: 'Invalid or expired token.' });
    }

    try {
        // Check the database on every request, so deactivating an account
        // or changing a role takes effect immediately.
        const [rows] = await db.query(
            'SELECT id, role, username, is_active FROM users WHERE id = ?',
            [decoded.id]
        );

        if (rows.length === 0 || !rows[0].is_active) {
            return res.status(403).json({ message: 'Your account is inactive. Please contact your Administrator.' });
        }

        // Use the CURRENT role from the database, not the one inside the token
        req.user = { id: rows[0].id, role: rows[0].role, username: rows[0].username };
        next();
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Something went wrong. Please try again.' });
    }
}

module.exports = verifyToken;