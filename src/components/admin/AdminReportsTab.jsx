import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TableContainer,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Paper,
  LinearProgress,
  Chip,
  Alert,
  Divider
} from '@mui/material';
import { reportService } from '../../services/reportService';
import { formatDuration } from '../../utils/formatDuration';
import { formatMonthYear } from '../../utils/formatDate';
import LoadingState from '../common/LoadingState';
import EmptyState from '../common/EmptyState';
import Button from '../common/Button';

const PERIOD_OPTIONS = [
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
  { value: '1y', label: 'Last year' },
  { value: 'all', label: 'All time' },
  { value: 'custom', label: 'Custom range' }
];

const PRIORITY_STYLES = {
  Critical: { bgcolor: '#FEE2E2', color: '#991B1B' },
  High: { bgcolor: '#FFEDD5', color: '#C2410C' },
  Medium: { bgcolor: '#FEF3C7', color: '#B45309' },
  Low: { bgcolor: '#E0F2FE', color: '#0369A1' },
  'Not set': { bgcolor: '#F1F5F9', color: '#475569' }
};

const AdminReportsTab = ({ onShowToast }) => {
  const [period, setPeriod] = useState('30d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloadingCsv, setDownloadingCsv] = useState(false);
  const [error, setError] = useState('');

  const fetchReport = useCallback(async (params) => {
    setLoading(true);
    setError('');
    try {
      const data = await reportService.getSummary(params);
      setReportData(data);
    } catch (err) {
      setError(err.message || 'Failed to fetch report summary.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch initial 30d report on mount
  useEffect(() => {
    fetchReport({ range: '30d' });
  }, [fetchReport]);

  const handlePeriodChange = (newPeriod) => {
    setPeriod(newPeriod);
    if (newPeriod !== 'custom') {
      fetchReport({ range: newPeriod });
    }
  };

  const isCustomValid = Boolean(
    customFrom &&
    customTo &&
    customFrom <= customTo
  );

  const handleApplyCustom = () => {
    if (!isCustomValid) return;
    fetchReport({ from: customFrom, to: customTo });
  };

  const handleRefresh = () => {
    if (period === 'custom') {
      if (isCustomValid) {
        fetchReport({ from: customFrom, to: customTo });
      }
    } else {
      fetchReport({ range: period });
    }
  };

  const periodText = useMemo(() => {
    if (reportData?.range === 'custom' || period === 'custom') {
      if (reportData?.from && reportData?.to) {
        return `${reportData.from} to ${reportData.to}`;
      }
      if (customFrom && customTo) {
        return `${customFrom} to ${customTo}`;
      }
      return 'Custom range';
    }
    const found = PERIOD_OPTIONS.find((opt) => opt.value === (reportData?.range || period));
    return found ? found.label : period;
  }, [reportData, period, customFrom, customTo]);

  const summary = reportData?.summary || {
    total: 0,
    resolved: 0,
    open: 0,
    assignedMeasured: 0,
    avgAssignSeconds: null,
    resolvedMeasured: 0,
    avgResolveSeconds: null
  };

  const byCategory = reportData?.byCategory || [];
  const byPriority = reportData?.byPriority || [];
  const byTechnician = reportData?.byTechnician || [];

  // Pivot monthly trend data
  const { presentCategories, monthlyRows } = useMemo(() => {
    const rawMonthList = reportData?.byMonth || [];
    if (rawMonthList.length === 0) {
      return { presentCategories: [], monthlyRows: [] };
    }

    // Build category columns from categories present
    const catOrder = [];
    const seenCats = new Set();
    byCategory.forEach((c) => {
      if (c.category && !seenCats.has(c.category)) {
        seenCats.add(c.category);
        catOrder.push(c.category);
      }
    });
    rawMonthList.forEach((m) => {
      if (m.category && !seenCats.has(m.category)) {
        seenCats.add(m.category);
        catOrder.push(m.category);
      }
    });

    // Group counts by month
    const monthMap = new Map();
    rawMonthList.forEach((item) => {
      if (!monthMap.has(item.month)) {
        monthMap.set(item.month, {});
      }
      monthMap.get(item.month)[item.category] = item.total;
    });

    const sortedMonths = Array.from(monthMap.keys()).sort();

    const rows = sortedMonths.map((ym) => {
      const counts = monthMap.get(ym) || {};
      let rowTotal = 0;
      const catCounts = {};
      catOrder.forEach((cat) => {
        const val = counts[cat] || 0;
        catCounts[cat] = val;
        rowTotal += val;
      });
      return {
        rawMonth: ym,
        formattedMonth: formatMonthYear(ym),
        catCounts,
        total: rowTotal
      };
    });

    return { presentCategories: catOrder, monthlyRows: rows };
  }, [reportData, byCategory]);

  const summaryCards = [
    {
      title: 'Tickets submitted',
      value: summary.total
    },
    {
      title: 'Resolved/Closed',
      value: summary.resolved
    },
    {
      title: 'Still open',
      value: summary.open
    },
    {
      title: 'Average time to assign',
      value: formatDuration(summary.avgAssignSeconds),
      subtext: `based on ${summary.assignedMeasured} ticket${summary.assignedMeasured === 1 ? '' : 's'}`
    },
    {
      title: 'Average time to resolve',
      value: formatDuration(summary.avgResolveSeconds),
      subtext: `based on ${summary.resolvedMeasured} ticket${summary.resolvedMeasured === 1 ? '' : 's'}`
    }
  ];

  const handleExportReportCsv = async () => {
    setDownloadingCsv(true);
    try {
      const periodParam =
        period === 'custom'
          ? { from: customFrom, to: customTo }
          : { range: period };
      await reportService.downloadReportCsv(periodParam);
    } catch (err) {
      if (onShowToast) {
        onShowToast(err.message || 'Failed to export report CSV.', 'error');
      } else {
        setError(err.message || 'Failed to export report CSV.');
      }
    } finally {
      setDownloadingCsv(false);
    }
  };

  const handlePrint = () => {
    const periodParam =
      period === 'custom'
        ? { from: customFrom, to: customTo }
        : { range: period };
    reportService.logPrint(periodParam).catch(() => {});
    window.print();
  };

  return (
    <Box>
      {/* Top Header & Controls */}
      <Box
        className="report-filter-controls"
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          mb: 3,
          flexWrap: 'wrap',
          gap: 2
        }}
      >
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700, color: 'text.primary', mb: 0.5 }}>
            Ticket Reports & Performance
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Period: <Box component="span" sx={{ fontWeight: 700, color: 'primary.main' }}>{periodText}</Box> • Read-only metrics, resolution times, and category breakdown.
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, flexWrap: 'wrap' }}>
          <FormControl size="small" sx={{ minWidth: 160 }}>
            <InputLabel id="report-period-select-label">Period</InputLabel>
            <Select
              labelId="report-period-select-label"
              id="report-period-select"
              value={period}
              label="Period"
              onChange={(e) => handlePeriodChange(e.target.value)}
              disabled={loading}
              sx={{ bgcolor: '#FFFFFF', borderRadius: '8px' }}
            >
              {PERIOD_OPTIONS.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>
                  {opt.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {/* Custom Date Range Inputs */}
          {period === 'custom' && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
              <input
                type="date"
                aria-label="From date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                style={{
                  padding: '7px 10px',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  fontSize: '0.875rem',
                  fontFamily: 'inherit',
                  backgroundColor: '#FFFFFF',
                  color: '#0F172A'
                }}
              />
              <Typography variant="body2" color="text.secondary">
                to
              </Typography>
              <input
                type="date"
                aria-label="To date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                style={{
                  padding: '7px 10px',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  fontSize: '0.875rem',
                  fontFamily: 'inherit',
                  backgroundColor: '#FFFFFF',
                  color: '#0F172A'
                }}
              />
              <Button
                variant="contained"
                size="medium"
                onClick={handleApplyCustom}
                disabled={!isCustomValid || loading}
                sx={{
                  height: 40,
                  borderRadius: '8px',
                  textTransform: 'none',
                  fontWeight: 600
                }}
              >
                Apply
              </Button>
            </Box>
          )}

          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <Button
              variant="outlined"
              color="primary"
              size="medium"
              onClick={handleExportReportCsv}
              disabled={loading || downloadingCsv}
              sx={{
                height: 40,
                borderRadius: '8px',
                textTransform: 'none',
                fontWeight: 600
              }}
            >
              {downloadingCsv ? 'Preparing...' : 'Export report (CSV)'}
            </Button>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5, textAlign: 'center' }}>
              Downloads the report shown above for the selected period.
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <Button
              variant="outlined"
              color="inherit"
              size="medium"
              onClick={handlePrint}
              disabled={loading}
              sx={{
                borderColor: '#CBD5E1',
                color: 'text.primary',
                height: 40,
                borderRadius: '8px',
                textTransform: 'none',
                fontWeight: 600
              }}
            >
              Print / Save as PDF
            </Button>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5, textAlign: 'center' }}>
              Prints the formatted report.
            </Typography>
          </Box>

          <Button
            variant="outlined"
            color="inherit"
            size="medium"
            onClick={handleRefresh}
            disabled={loading}
            sx={{
              borderColor: '#CBD5E1',
              color: 'text.primary',
              px: 2.5,
              height: 40,
              borderRadius: '8px',
              textTransform: 'none',
              fontWeight: 600
            }}
          >
            Refresh
          </Button>
        </Box>
      </Box>

      {/* Print-only Header */}
      <Box className="report-print-header" sx={{ display: 'none', mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 700, color: '#000000', mb: 0.5 }}>
          IT Help Desk - Ticket Report
        </Typography>
        <Typography variant="body2" sx={{ color: '#334155', mb: 1.5 }}>
          Period: {periodText} • Generated on {new Date().toLocaleString()}
        </Typography>
        <Divider sx={{ borderColor: '#000000', borderWidth: 1 }} />
      </Box>

      <style>{`
        @media print {
          /* Hide the navbar, the tabs, every button, and the period/filter controls */
          header,
          nav,
          .MuiAppBar-root,
          .MuiTabs-root,
          button,
          .MuiButton-root,
          .MuiButtonBase-root,
          .no-print,
          .report-filter-controls {
            display: none !important;
          }

          /* Show the print header */
          .report-print-header {
            display: block !important;
          }

          /* Only the Reports content is printed */
          body, html {
            background: #FFFFFF !important;
            color: #000000 !important;
            margin: 0 !important;
            padding: 0 !important;
          }

          /* Keep the chip and bar colors */
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          /* Show full-width tables with NO horizontal scroll container */
          .MuiTableContainer-root,
          .MuiTable-root,
          table {
            overflow: visible !important;
            width: 100% !important;
            max-width: 100% !important;
            table-layout: auto !important;
          }

          /* Avoid breaking a row or a card across pages */
          tr,
          .MuiTableRow-root,
          .MuiCard-root,
          .MuiPaper-root {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
        }
      `}</style>

      {/* Backend Error State */}
      {error && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: '8px' }}>
          {error}
        </Alert>
      )}

      {/* Loading State */}
      {loading ? (
        <Box sx={{ py: 6 }}>
          <LoadingState message="Loading report data..." minHeight={240} />
        </Box>
      ) : summary.total === 0 ? (
        /* Empty State */
        <Paper sx={{ p: 4, borderRadius: '12px', border: '1px solid #E2E8F0', bgcolor: '#FFFFFF' }}>
          <EmptyState
            title="No tickets in this period."
            description="There are no tickets submitted or recorded during the selected time period."
          />
        </Paper>
      ) : (
        /* Report Content */
        <>
          {/* Summary Cards */}
          <Grid container spacing={2.5} sx={{ mb: 1 }}>
            {summaryCards.map((card) => (
              <Grid item xs={12} sm={6} md={4} lg={2.4} key={card.title}>
                <Card
                  sx={{
                    borderRadius: '12px',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.05)',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    transition: 'transform 0.2s',
                    '&:hover': { transform: 'translateY(-2px)' }
                  }}
                >
                  <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
                    <Typography
                      variant="caption"
                      sx={{
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        display: 'block',
                        mb: 0.5,
                        color: 'text.secondary'
                      }}
                    >
                      {card.title}
                    </Typography>
                    <Typography
                      variant="h4"
                      sx={{ fontWeight: 700, color: 'text.primary', lineHeight: 1.2 }}
                    >
                      {card.value}
                    </Typography>
                    {card.subtext && (
                      <Typography
                        variant="caption"
                        sx={{ color: 'text.secondary', display: 'block', mt: 0.5, fontWeight: 500 }}
                      >
                        {card.subtext}
                      </Typography>
                    )}
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>

          {/* Definitions Note */}
          <Typography
            variant="body2"
            sx={{
              color: 'text.secondary',
              mt: 1.5,
              mb: 3.5,
              fontSize: '0.82rem',
              lineHeight: 1.5
            }}
          >
            Time to assign = from submission until a technician takes ownership. Time to resolve = from submission until first marked Resolved. Older tickets without these timestamps are not counted.
          </Typography>

          {/* Table 1: Tickets by category */}
          <Box sx={{ mb: 4 }}>
            <Box sx={{ mb: 1.5 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'text.primary' }}>
                Tickets by category
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                Use this to track hardware failure trends.
              </Typography>
            </Box>
            <TableContainer
              component={Paper}
              sx={{ borderRadius: '12px', border: '1px solid #E2E8F0', overflowX: 'auto' }}
            >
              <Table sx={{ minWidth: 600 }}>
                <TableHead sx={{ bgcolor: '#F8FAFC' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600, color: 'text.secondary', width: '35%' }}>
                      Category
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600, color: 'text.secondary', width: '20%' }}>
                      Count
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600, color: 'text.secondary', width: '20%' }}>
                      Percentage of Total
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600, color: 'text.secondary', width: '25%' }}>
                      Distribution
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {byCategory.length > 0 ? (
                    byCategory.map((row) => {
                      const pct = summary.total > 0 ? (row.total / summary.total) * 100 : 0;
                      return (
                        <TableRow key={row.category} hover sx={{ '&:last-child td': { border: 0 } }}>
                          <TableCell sx={{ fontWeight: 600, color: 'text.primary' }}>
                            {row.category}
                          </TableCell>
                          <TableCell sx={{ color: 'text.secondary' }}>{row.total}</TableCell>
                          <TableCell sx={{ color: 'text.secondary' }}>
                            {pct.toFixed(1)}%
                          </TableCell>
                          <TableCell>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <LinearProgress
                                variant="determinate"
                                value={pct}
                                sx={{
                                  flexGrow: 1,
                                  height: 8,
                                  borderRadius: 4,
                                  bgcolor: '#EDE9FE',
                                  '& .MuiLinearProgress-bar': {
                                    bgcolor: '#7C3AED',
                                    borderRadius: 4
                                  }
                                }}
                              />
                            </Box>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={4} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                        No categories found.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>

          {/* Table 2: Response time by priority */}
          <Box sx={{ mb: 4 }}>
            <Box sx={{ mb: 1.5 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'text.primary' }}>
                Response time by priority
              </Typography>
            </Box>
            <TableContainer
              component={Paper}
              sx={{ borderRadius: '12px', border: '1px solid #E2E8F0', overflowX: 'auto' }}
            >
              <Table sx={{ minWidth: 600 }}>
                <TableHead sx={{ bgcolor: '#F8FAFC' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600, color: 'text.secondary', width: '25%' }}>
                      Priority
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600, color: 'text.secondary', width: '25%' }}>
                      Tickets
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600, color: 'text.secondary', width: '25%' }}>
                      Average time to assign
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600, color: 'text.secondary', width: '25%' }}>
                      Average time to resolve
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {byPriority.length > 0 ? (
                    byPriority.map((row) => {
                      const badge = PRIORITY_STYLES[row.priority] || PRIORITY_STYLES['Not set'];
                      return (
                        <TableRow key={row.priority} hover sx={{ '&:last-child td': { border: 0 } }}>
                          <TableCell>
                            <Chip
                              label={row.priority}
                              size="small"
                              sx={{
                                bgcolor: badge.bgcolor,
                                color: badge.color,
                                fontWeight: 600,
                                borderRadius: '4px',
                                fontSize: '0.75rem',
                                height: 22
                              }}
                            />
                          </TableCell>
                          <TableCell sx={{ color: 'text.secondary' }}>{row.total}</TableCell>
                          <TableCell sx={{ color: 'text.secondary' }}>
                            {formatDuration(row.avgAssignSeconds)}
                          </TableCell>
                          <TableCell sx={{ color: 'text.secondary' }}>
                            {formatDuration(row.avgResolveSeconds)}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={4} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                        No priority data available.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>

          {/* Table 3: Monthly trend */}
          <Box sx={{ mb: 4 }}>
            <Box sx={{ mb: 1.5 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'text.primary' }}>
                Monthly trend
              </Typography>
            </Box>
            <TableContainer
              component={Paper}
              sx={{ borderRadius: '12px', border: '1px solid #E2E8F0', overflowX: 'auto' }}
            >
              <Table sx={{ minWidth: 650 }}>
                <TableHead sx={{ bgcolor: '#F8FAFC' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>
                      Month
                    </TableCell>
                    {presentCategories.map((cat) => (
                      <TableCell
                        key={cat}
                        align="right"
                        sx={{ fontWeight: 600, color: 'text.secondary' }}
                      >
                        {cat}
                      </TableCell>
                    ))}
                    <TableCell
                      align="right"
                      sx={{ fontWeight: 700, color: 'text.primary' }}
                    >
                      Total
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {monthlyRows.length > 0 ? (
                    monthlyRows.map((row) => (
                      <TableRow key={row.rawMonth} hover sx={{ '&:last-child td': { border: 0 } }}>
                        <TableCell sx={{ fontWeight: 600, color: 'text.primary', whiteSpace: 'nowrap' }}>
                          {row.formattedMonth}
                        </TableCell>
                        {presentCategories.map((cat) => (
                          <TableCell key={cat} align="right" sx={{ color: 'text.secondary' }}>
                            {row.catCounts[cat] ?? 0}
                          </TableCell>
                        ))}
                        <TableCell align="right" sx={{ fontWeight: 700, color: 'text.primary' }}>
                          {row.total}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell
                        colSpan={presentCategories.length + 2}
                        align="center"
                        sx={{ py: 3, color: 'text.secondary' }}
                      >
                        No monthly data recorded.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>

          {/* Table 4: Tickets per technician */}
          <Box sx={{ mb: 4 }}>
            <Box sx={{ mb: 1.5 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'text.primary' }}>
                Tickets per technician
              </Typography>
            </Box>
            <TableContainer
              component={Paper}
              sx={{ borderRadius: '12px', border: '1px solid #E2E8F0', overflowX: 'auto' }}
            >
              <Table sx={{ minWidth: 600 }}>
                <TableHead sx={{ bgcolor: '#F8FAFC' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600, color: 'text.secondary', width: '35%' }}>
                      Technician Name
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600, color: 'text.secondary', width: '20%' }}>
                      Tickets Handled
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600, color: 'text.secondary', width: '20%' }}>
                      Resolved
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600, color: 'text.secondary', width: '25%' }}>
                      Average Time to Resolve
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {byTechnician.length > 0 ? (
                    byTechnician.map((tech) => (
                      <TableRow key={tech.id} hover sx={{ '&:last-child td': { border: 0 } }}>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                              {tech.fullName}
                            </Typography>
                            {!tech.isActive && (
                              <Chip
                                label="Deactivated"
                                size="small"
                                sx={{
                                  bgcolor: '#FEE2E2',
                                  color: '#991B1B',
                                  fontWeight: 600,
                                  borderRadius: '4px',
                                  fontSize: '0.72rem',
                                  height: 20
                                }}
                              />
                            )}
                          </Box>
                        </TableCell>
                        <TableCell sx={{ color: 'text.secondary' }}>{tech.total}</TableCell>
                        <TableCell sx={{ color: 'text.secondary' }}>{tech.resolved}</TableCell>
                        <TableCell sx={{ color: 'text.secondary' }}>
                          {formatDuration(tech.avgResolveSeconds)}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={4} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                        No technician assignments recorded for this period.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        </>
      )}
    </Box>
  );
};

export default AdminReportsTab;
