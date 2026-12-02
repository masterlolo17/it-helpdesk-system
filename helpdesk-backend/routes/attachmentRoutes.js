const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const db = require('../config/db');
const verifyToken = require('../middleware/authMiddleware');
const { logAction } = require('../utils/auditLogger');

// ---------- Settings (change here if needed) ----------
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
const ALLOWED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.pdf', '.txt', '.log']; // files from the requester
const PROOF_EXTENSIONS = ['.png', '.jpg', '.jpeg'];                          // proof of resolution: images only
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB per file
const MAX_FILES = 3;                   // files per single upload
const MAX_FILES_PER_TICKET = 5;        // requester files on one ticket
const MAX_PROOF_PER_TICKET = 3;        // proof images on one ticket
const DELETABLE_STATUSES = ['Pending Review', 'Assigned']; // End User may remove own files only before work starts
const LOCKED_STATUSES = ['Resolved', 'Closed'];            // no more files from the End User; proof is locked
const PROOF_UPLOAD_STATUSES = ['Assigned', 'In Progress']; // proof can be added only while working on the ticket

// Create the uploads folder automatically if it does not exist
if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR);
}

// ---------- Multer: where and how files are saved ----------
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOAD_DIR),
    filename: (req, file, cb) => {
        // Random name so it cannot be guessed. Keep only the extension.
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, crypto.randomBytes(16).toString('hex') + ext);
    },
});

function makeUploader(allowedExtensions, errorCode) {
    return multer({
        storage,
        limits: { fileSize: MAX_FILE_SIZE, files: MAX_FILES },
        fileFilter: (req, file, cb) => {
            const ext = path.extname(file.originalname).toLowerCase();
            if (!allowedExtensions.includes(ext)) {
                return cb(new Error(errorCode));
            }
            cb(null, true);
        },
    });
}

const uploadFiles = makeUploader(ALLOWED_EXTENSIONS, 'FILE_TYPE_NOT_ALLOWED');
const uploadProof = makeUploader(PROOF_EXTENSIONS, 'PROOF_TYPE_NOT_ALLOWED');

function uploadErrorMessage(err) {
    if (err.code === 'LIMIT_FILE_SIZE') return 'File is too large (max 5 MB per file).';
    if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
        return 'Too many files or wrong field name (max 3 files, field name "files").';
    }
    if (err.message === 'FILE_TYPE_NOT_ALLOWED') return 'File type not allowed. Allowed: png, jpg, jpeg, pdf, txt, log.';
    if (err.message === 'PROOF_TYPE_NOT_ALLOWED') return 'Proof must be an image (png, jpg, or jpeg).';
    return null;
}

// ---------- Access check: can this user see this ticket? ----------
async function checkTicketAccess(req, res, next) {
    try {
        const [rows] = await db.query('SELECT * FROM tickets WHERE id = ?', [req.params.ticketId]);
        if (rows.length === 0) {
            return res.status(404).json({ message: 'Ticket not found.' });
        }

        const ticket = rows[0];
        const isStaff = req.user.role === 'technician' || req.user.role === 'admin';

        // End Users can only access attachments of their OWN tickets
        if (!isStaff && ticket.submitted_by !== req.user.id) {
            return res.status(404).json({ message: 'Ticket not found.' });
        }

        req.ticket = ticket;
        next();
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Something went wrong. Please try again.' });
    }
}

// Normal files: only the requester, and not after the ticket is resolved or closed
function requireRequester(req, res, next) {
    if (req.user.role !== 'end_user') {
        return res.status(403).json({ message: 'Only the requester can add files to the ticket. Technicians upload proof of resolution instead.' });
    }
    if (LOCKED_STATUSES.includes(req.ticket.status)) {
        return res.status(403).json({ message: 'Files can no longer be added to a resolved or closed ticket.' });
    }
    next();
}

// Proof of resolution: only the assigned technician, while working on the ticket
function requireAssignedTechnician(req, res, next) {
    if (req.user.role !== 'technician' || req.ticket.assigned_to !== req.user.id) {
        return res.status(403).json({ message: 'Only the assigned technician can upload proof of resolution.' });
    }
    if (!PROOF_UPLOAD_STATUSES.includes(req.ticket.status)) {
        return res.status(400).json({ message: 'Proof can only be added while the ticket is Assigned or In Progress.' });
    }
    next();
}

// Builds the upload handler for normal files (isProof = false) or proof (isProof = true).
// The access checks above run BEFORE multer, so nothing is saved to disk if the user may not upload.
function uploadHandler(uploader, isProof) {
    return (req, res) => {
        uploader.array('files', MAX_FILES)(req, res, async (err) => {
            if (err) {
                const message = uploadErrorMessage(err);
                if (message) {
                    return res.status(400).json({ message });
                }
                console.error(err);
                return res.status(400).json({ message: 'Upload failed.' });
            }

            if (!req.files || req.files.length === 0) {
                return res.status(400).json({ message: 'No file uploaded.' });
            }

            try {
                // Each kind has its own limit per ticket. The files are already on disk
                // at this point, so delete them again if the limit would be exceeded.
                const limit = isProof ? MAX_PROOF_PER_TICKET : MAX_FILES_PER_TICKET;
                const [countRows] = await db.query(
                    'SELECT COUNT(*) AS total FROM attachments WHERE ticket_id = ? AND is_proof = ?',
                    [req.params.ticketId, isProof]
                );

                if (Number(countRows[0].total) + req.files.length > limit) {
                    req.files.forEach((f) => fs.unlink(f.path, () => { }));
                    return res.status(400).json({
                        message: isProof
                            ? `A ticket can have at most ${limit} proof images.`
                            : `A ticket can have at most ${limit} attachments.`,
                    });
                }

                for (const f of req.files) {
                    await db.query(
                        `INSERT INTO attachments (ticket_id, uploaded_by, original_name, stored_name, mime_type, size_bytes, is_proof)
                         VALUES (?, ?, ?, ?, ?, ?, ?)`,
                        [req.params.ticketId, req.user.id, path.basename(f.originalname), f.filename, f.mimetype, f.size, isProof]
                    );
                }

                const names = req.files.map((f) => path.basename(f.originalname)).join(', ');
                logAction(req, 'ATTACHMENT_UPLOADED', `Ticket #${req.params.ticketId}: ${isProof ? 'proof - ' : ''}${names}`);

                res.status(201).json({
                    message: isProof ? 'Proof uploaded.' : 'Files uploaded.',
                    count: req.files.length,
                });
            } catch (dbErr) {
                // If saving to the database fails, delete the files we just saved
                req.files.forEach((f) => fs.unlink(f.path, () => { }));
                console.error(dbErr);
                res.status(500).json({ message: 'Something went wrong. Please try again.' });
            }
        });
    };
}

// ---------- Upload normal files to a ticket (End User) ----------
router.post('/:ticketId', verifyToken, checkTicketAccess, requireRequester, uploadHandler(uploadFiles, false));

// ---------- Upload PROOF of resolution (assigned technician) ----------
router.post('/:ticketId/proof', verifyToken, checkTicketAccess, requireAssignedTechnician, uploadHandler(uploadProof, true));

// ---------- List attachments of a ticket (info only, not the files) ----------
router.get('/:ticketId', verifyToken, checkTicketAccess, async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT a.id, a.uploaded_by, a.original_name, a.mime_type, a.size_bytes, a.is_proof, a.created_at,
                    u.full_name AS uploaded_by_name
             FROM attachments a
             JOIN users u ON a.uploaded_by = u.id
             WHERE a.ticket_id = ?
             ORDER BY a.created_at ASC`,
            [req.params.ticketId]
        );

        const isAdmin = req.user.role === 'admin';
        const status = req.ticket.status;

        // The backend decides who may remove which file, so the frontend
        // does not have to repeat these rules.
        const result = rows.map(({ uploaded_by, ...rest }) => {
            const isProof = !!rest.is_proof;
            let canDelete = false;

            if (isProof) {
                // Proof: only the technician who uploaded it, and only before the ticket is resolved
                canDelete = req.user.role === 'technician' && uploaded_by === req.user.id && !LOCKED_STATUSES.includes(status);
            } else {
                canDelete =
                    isAdmin ||
                    (req.user.role === 'end_user' && uploaded_by === req.user.id && DELETABLE_STATUSES.includes(status));
            }

            return { ...rest, is_proof: isProof, can_delete: canDelete };
        });

        res.json(result);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Something went wrong. Please try again.' });
    }
});

// ---------- Download one file ----------
router.get('/file/:id', verifyToken, async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT a.*, t.submitted_by
             FROM attachments a
             JOIN tickets t ON a.ticket_id = t.id
             WHERE a.id = ?`,
            [req.params.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ message: 'File not found.' });
        }

        const attachment = rows[0];
        const isStaff = req.user.role === 'technician' || req.user.role === 'admin';

        if (!isStaff && attachment.submitted_by !== req.user.id) {
            return res.status(404).json({ message: 'File not found.' });
        }

        // stored_name was generated by us (never typed by the user),
        // so it is safe to build the path from it.
        const filePath = path.join(UPLOAD_DIR, attachment.stored_name);

        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ message: 'File is missing on the server.' });
        }

        logAction(req, 'ATTACHMENT_DOWNLOADED', `Ticket #${attachment.ticket_id}: ${attachment.is_proof ? 'proof - ' : ''}${attachment.original_name}`);

        res.download(filePath, attachment.original_name);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Something went wrong. Please try again.' });
    }
});

// ---------- Remove one file ----------
router.delete('/file/:id', verifyToken, async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT a.*, t.submitted_by, t.status AS ticket_status
             FROM attachments a
             JOIN tickets t ON a.ticket_id = t.id
             WHERE a.id = ?`,
            [req.params.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ message: 'File not found.' });
        }

        const attachment = rows[0];
        const role = req.user.role;

        if (role === 'end_user' && attachment.submitted_by !== req.user.id) {
            return res.status(404).json({ message: 'File not found.' });
        }

        if (attachment.is_proof) {
            // Proof: only the technician who uploaded it, and only before the ticket is resolved
            if (role !== 'technician' || attachment.uploaded_by !== req.user.id) {
                return res.status(403).json({ message: 'Access denied.' });
            }
            if (LOCKED_STATUSES.includes(attachment.ticket_status)) {
                return res.status(403).json({ message: 'Proof cannot be removed once the ticket is Resolved or Closed.' });
            }
        } else {
            if (role === 'technician') {
                return res.status(403).json({ message: 'Access denied.' });
            }
            if (role === 'end_user') {
                if (attachment.uploaded_by !== req.user.id) {
                    return res.status(403).json({ message: 'Access denied.' });
                }
                if (!DELETABLE_STATUSES.includes(attachment.ticket_status)) {
                    return res.status(403).json({ message: 'Files can no longer be removed once work on the ticket has started.' });
                }
            }
        }

        // 1) remove the database record, 2) remove the real file from disk
        await db.query('DELETE FROM attachments WHERE id = ?', [attachment.id]);

        fs.unlink(path.join(UPLOAD_DIR, attachment.stored_name), (unlinkErr) => {
            if (unlinkErr) console.error('Could not delete file from disk:', unlinkErr.message);
        });

        logAction(req, 'ATTACHMENT_DELETED', `Ticket #${attachment.ticket_id}: ${attachment.is_proof ? 'proof - ' : ''}${attachment.original_name}`);

        res.json({ message: 'File removed.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Something went wrong. Please try again.' });
    }
});

module.exports = router;