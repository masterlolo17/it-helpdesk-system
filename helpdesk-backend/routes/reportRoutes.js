const express = require('express');
const router = express.Router();
const db = require('../config/db');
const verifyToken = require('../middleware/authMiddleware');
const requireAdmin = require('../middleware/requireAdmin');
const { logAction } = require('../utils/auditLogger');

// Preset report periods in days. null = all time.
const RANGES = { '7d': 7, '30d': 30, '90d': 90, '1y': 365, all: null };
const RANGE_LABELS = { '7d': 'Last 7 days', '30d': 'Last 30 days', '90d': 'Last 90 days', '1y': 'Last year', all: 'All time' };
const PRIORITY_ORDER = ['Critical', 'High', 'Medium', 'Low', 'Not set'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Only durations that make sense are counted: the later time must not be before the earlier one.
// (Rows with impossible times, for example from hand-edited test data, are skipped.)
const ASSIGN_SECS = `CASE WHEN t.assigned_at >= t.created_at THEN TIMESTAMPDIFF(SECOND, t.created_at, t.assigned_at) END`;
const RESOLVE_SECS = `CASE WHEN t.resolved_at >= t.created_at THEN TIMESTAMPDIFF(SECOND, t.created_at, t.resolved_at) END`;

const toCount = (v) => Number(v) || 0;
const toSeconds = (v) => (v === null || v === undefined ? null : Math.round(Number(v)));

// Accepts "YYYY-MM-DD" and checks that it is a real calendar date
function parseDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const d = new Date(`${value}T00:00:00Z`);
    if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value) return null;
    return value;
}

// Builds the date part of a WHERE clause from from/to (whole days, both included)
// or from a preset "range". defaultRange is used when nothing is given.
function buildDateFilter(source, defaultRange) {
    const hasFrom = source.from !== undefined && source.from !== '';
    const hasTo = source.to !== undefined && source.to !== '';

    if (hasFrom || hasTo) {
        const from = hasFrom ? parseDate(source.from) : null;
        const to = hasTo ? parseDate(source.to) : null;

        if ((hasFrom && !from) || (hasTo && !to)) {
            return { error: 'Please use valid dates (YYYY-MM-DD).' };
        }
        if (from && to && from > to) {
            return { error: 'The start date must not be after the end date.' };
        }

        const conditions = [];
        const params = [];
        if (from) {
            conditions.push('t.created_at >= ?');
            params.push(from);
        }
        if (to) {
            conditions.push('t.created_at < DATE_ADD(?, INTERVAL 1 DAY)');
            params.push(to);
        }
        return { range: 'custom', from, to, conditions, params };
    }

    const requested = source.range;
    const range =
        typeof requested === 'string' && Object.prototype.hasOwnProperty.call(RANGES, requested)
            ? requested
            : defaultRange;
    const days = RANGES[range];

    return {
        range,
        from: null,
        to: null,
        conditions: days ? ['t.created_at >= (NOW() - INTERVAL ? DAY)'] : [],
        params: days ? [days] : [],
    };
}

// Period as shown on the report, for example "Last 7 days" or "2026-10-01 to 2026-10-31"
function periodText(filter) {
    return filter.range === 'custom'
        ? `${filter.from || 'start'} to ${filter.to || 'today'}`
        : RANGE_LABELS[filter.range];
}

// Makes a value safe for one CSV cell: quotes, line breaks, and spreadsheet formulas
function csvCell(value) {
    if (value === null || value === undefined || value === '') return '';
    if (typeof value === 'number') return String(value);

    let text = String(value).replace(/\r\n|\r|\n/g, ' ');

    // Plain numbers (for example "11.1") are written as they are
    if (/^-?\d+(\.\d+)?$/.test(text)) return text;

    // Text that starts with = + - @ (or a tab) could run as a formula in Excel
    if (/^[=+\-@\t]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
}

const toHours = (secs) => (secs === null || secs === undefined ? '' : (secs / 3600).toFixed(1));
const toPercent = (count, total) => (total > 0 ? `${((count / total) * 100).toFixed(1)}%` : '');

// The report numbers. The dashboard and the CSV both use this, so they always match.
async function getReportData(filter) {
    const where = filter.conditions.length ? `WHERE ${filter.conditions.join(' AND ')}` : '';
    const params = filter.params;

    const [totalsRes, categoryRes, priorityRes, monthRes, techRes] = await Promise.all([
        db.query(
            `SELECT COUNT(*) AS total,
                    SUM(t.status IN ('Resolved', 'Closed')) AS resolved,
                    SUM(t.status NOT IN ('Resolved', 'Closed')) AS open_count,
                    COUNT(${ASSIGN_SECS}) AS assigned_measured,
                    AVG(${ASSIGN_SECS}) AS avg_assign_secs,
                    COUNT(${RESOLVE_SECS}) AS resolved_measured,
                    AVG(${RESOLVE_SECS}) AS avg_resolve_secs
             FROM tickets t ${where}`,
            params
        ),
        db.query(
            `SELECT t.category, COUNT(*) AS total
             FROM tickets t ${where}
             GROUP BY t.category
             ORDER BY total DESC`,
            params
        ),
        db.query(
            `SELECT COALESCE(t.priority, 'Not set') AS priority,
                    COUNT(*) AS total,
                    COUNT(${ASSIGN_SECS}) AS assigned_measured,
                    AVG(${ASSIGN_SECS}) AS avg_assign_secs,
                    COUNT(${RESOLVE_SECS}) AS resolved_measured,
                    AVG(${RESOLVE_SECS}) AS avg_resolve_secs
             FROM tickets t ${where}
             GROUP BY t.priority`,
            params
        ),
        db.query(
            `SELECT DATE_FORMAT(t.created_at, '%Y-%m') AS ym, t.category, COUNT(*) AS total
             FROM tickets t ${where}
             GROUP BY ym, t.category
             ORDER BY ym ASC, total DESC`,
            params
        ),
        db.query(
            `SELECT u.id, u.full_name, u.is_active,
                    COUNT(*) AS total,
                    SUM(t.status IN ('Resolved', 'Closed')) AS resolved,
                    AVG(${RESOLVE_SECS}) AS avg_resolve_secs
             FROM tickets t
             JOIN users u ON t.assigned_to = u.id
             ${where}
             GROUP BY u.id, u.full_name, u.is_active
             ORDER BY total DESC`,
            params
        ),
    ]);

    const totals = totalsRes[0][0];

    return {
        summary: {
            total: toCount(totals.total),
            resolved: toCount(totals.resolved),
            open: toCount(totals.open_count),
            assignedMeasured: toCount(totals.assigned_measured),
            avgAssignSeconds: toSeconds(totals.avg_assign_secs),
            resolvedMeasured: toCount(totals.resolved_measured),
            avgResolveSeconds: toSeconds(totals.avg_resolve_secs),
        },
        byCategory: categoryRes[0].map((r) => ({
            category: r.category,
            total: toCount(r.total),
        })),
        byPriority: priorityRes[0]
            .map((r) => ({
                priority: r.priority,
                total: toCount(r.total),
                assignedMeasured: toCount(r.assigned_measured),
                avgAssignSeconds: toSeconds(r.avg_assign_secs),
                resolvedMeasured: toCount(r.resolved_measured),
                avgResolveSeconds: toSeconds(r.avg_resolve_secs),
            }))
            .sort((a, b) => PRIORITY_ORDER.indexOf(a.priority) - PRIORITY_ORDER.indexOf(b.priority)),
        byMonth: monthRes[0].map((r) => ({
            month: r.ym,
            category: r.category,
            total: toCount(r.total),
        })),
        byTechnician: techRes[0].map((r) => ({
            id: r.id,
            fullName: r.full_name,
            isActive: !!r.is_active,
            total: toCount(r.total),
            resolved: toCount(r.resolved),
            avgResolveSeconds: toSeconds(r.avg_resolve_secs),
        })),
    };
}

// Ticket report for the Admin dashboard (read-only).
// Examples: /api/reports/summary?range=30d   (7d, 30d, 90d, 1y, all)
//           /api/reports/summary?from=2026-10-01&to=2026-10-31
router.get('/summary', verifyToken, requireAdmin, async (req, res) => {
    const filter = buildDateFilter(req.query, '30d');
    if (filter.error) {
        return res.status(400).json({ message: filter.error });
    }

    try {
        const data = await getReportData(filter);
        res.json({ range: filter.range, from: filter.from, to: filter.to, ...data });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Something went wrong. Please try again.' });
    }
});

// The same report as a CSV file (Admin only). It has the same sections and numbers as the dashboard.
// Examples: /api/reports/export?range=7d
//           /api/reports/export?from=2026-10-01&to=2026-10-31
router.get('/export', verifyToken, requireAdmin, async (req, res) => {
    const filter = buildDateFilter(req.query, '30d');
    if (filter.error) {
        return res.status(400).json({ message: filter.error });
    }

    try {
        const data = await getReportData(filter);
        const { summary } = data;

        const [nowRows] = await db.query("SELECT DATE_FORMAT(NOW(), '%Y-%m-%d %H:%i') AS now_text");
        const nowText = nowRows[0].now_text;

        const lines = [];
        const add = (...cells) => lines.push(cells.map(csvCell).join(','));
        const blank = () => lines.push('');

        add('IT Help Desk - Ticket Report');
        add('Period', periodText(filter));
        add('Generated', nowText);
        blank();

        add('Summary');
        add('Metric', 'Value', 'Based on (tickets)');
        add('Tickets submitted', summary.total);
        add('Resolved / Closed', summary.resolved);
        add('Still open', summary.open);
        add('Average time to assign (hours)', toHours(summary.avgAssignSeconds), summary.assignedMeasured);
        add('Average time to resolve (hours)', toHours(summary.avgResolveSeconds), summary.resolvedMeasured);

        if (summary.total === 0) {
            blank();
            add('No tickets in this period.');
        } else {
            blank();
            add('Tickets by category');
            add('Category', 'Count', 'Percentage of Total');
            data.byCategory.forEach((c) => add(c.category, c.total, toPercent(c.total, summary.total)));

            blank();
            add('Response time by priority');
            add('Priority', 'Tickets', 'Average time to assign (hours)', 'Average time to resolve (hours)');
            data.byPriority.forEach((p) =>
                add(p.priority, p.total, toHours(p.avgAssignSeconds), toHours(p.avgResolveSeconds))
            );

            // Monthly trend: one row per month, one column per category, like the dashboard
            blank();
            add('Monthly trend');
            const categoryTotals = {};
            data.byMonth.forEach((m) => {
                categoryTotals[m.category] = (categoryTotals[m.category] || 0) + m.total;
            });
            const categories = Object.keys(categoryTotals).sort(
                (a, b) => categoryTotals[b] - categoryTotals[a] || a.localeCompare(b)
            );
            const months = [...new Set(data.byMonth.map((m) => m.month))];

            add('Month', ...categories, 'Total');
            months.forEach((month) => {
                const counts = categories.map((c) => {
                    const hit = data.byMonth.find((m) => m.month === month && m.category === c);
                    return hit ? hit.total : 0;
                });
                const total = counts.reduce((a, b) => a + b, 0);
                const [year, monthNumber] = month.split('-');
                add(`${MONTH_NAMES[Number(monthNumber) - 1]} ${year}`, ...counts, total);
            });

            blank();
            add('Tickets per technician');
            if (data.byTechnician.length === 0) {
                add('No tickets were assigned to a technician in this period.');
            } else {
                add('Technician', 'Status', 'Tickets handled', 'Resolved', 'Average time to resolve (hours)');
                data.byTechnician.forEach((t) =>
                    add(t.fullName, t.isActive ? 'Active' : 'Deactivated', t.total, t.resolved, toHours(t.avgResolveSeconds))
                );
            }
        }

        const stamp = nowText.replace(/-/g, '').replace(' ', '_').replace(':', '');

        logAction(req, 'REPORT_EXPORTED', `Report CSV (${periodText(filter)})`);

        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="ticket_report_${stamp}.csv"`);
        // The BOM makes Excel read the file as UTF-8
        res.send('\uFEFF' + lines.join('\r\n') + '\r\n');
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Something went wrong. Please try again.' });
    }
});

// The Admin pressed "Print / Save as PDF" on the report. The browser does the printing;
// this only records that it happened (the period is checked, free text is never logged).
router.post('/print-log', verifyToken, requireAdmin, (req, res) => {
    const filter = buildDateFilter(req.body || {}, '30d');
    if (filter.error) {
        return res.status(400).json({ message: filter.error });
    }

    logAction(req, 'REPORT_PRINTED', `Report printed or saved as PDF (${periodText(filter)})`);
    res.json({ message: 'Print recorded.' });
});

module.exports = router;