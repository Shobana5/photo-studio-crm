import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  IconButton,
  Chip,
  Alert,
  CircularProgress,
  Divider,
} from '@mui/material';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  ReceiptLong as ExpenseIcon,
  TrendingDown as TrendingDownIcon,
  AccountBalanceWallet as WalletIcon,
  Category as CategoryIcon,
} from '@mui/icons-material';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import { expensesAPI } from '../services/api';

const CATEGORIES = [
  'Equipment',
  'Travel',
  'Utility',
  'Studio Rent',
  'Salary & Freelance',
  'Marketing',
  'Printing & Album',
  'Other',
];

const COLORS = ['#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6', '#EC4899', '#6366F1', '#64748B'];

export const Expenses: React.FC = () => {
  const today = new Date();
  const [selectedYear, setSelectedYear] = useState<number>(today.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(today.getMonth() + 1);

  const [loading, setLoading] = useState<boolean>(true);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [totalMonthlyExpense, setTotalMonthlyExpense] = useState<number>(0);
  const [categoryBreakdown, setCategoryBreakdown] = useState<any[]>([]);
  const [error, setError] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState<string>('');

  // Modal State
  const [openModal, setOpenModal] = useState<boolean>(false);
  const [formTitle, setFormTitle] = useState<string>('');
  const [formAmount, setFormAmount] = useState<string>('');
  const [formDate, setFormDate] = useState<string>(today.toISOString().split('T')[0]);
  const [formCategory, setFormCategory] = useState<string>('Equipment');
  const [formNotes, setFormNotes] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const fetchExpenses = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await expensesAPI.getExpenses(selectedMonth, selectedYear);
      setExpenses(res.data.expenses || []);
      setTotalMonthlyExpense(res.data.totalMonthlyExpense || 0);
      setCategoryBreakdown(res.data.categoryBreakdown || []);
    } catch (err: any) {
      console.error('Failed to fetch expenses:', err);
      setError(err.response?.data?.message || 'Failed to load expenses.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExpenses();
  }, [selectedMonth, selectedYear]);

  const handleOpenModal = () => {
    setFormTitle('');
    setFormAmount('');
    setFormDate(today.toISOString().split('T')[0]);
    setFormCategory('Equipment');
    setFormNotes('');
    setOpenModal(true);
  };

  const handleCloseModal = () => {
    setOpenModal(false);
  };

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      setError('Expense title is required.');
      return;
    }
    const amt = parseFloat(formAmount);
    if (isNaN(amt) || amt <= 0) {
      setError('Please enter a valid amount greater than 0.');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      await expensesAPI.createExpense({
        title: formTitle.trim(),
        amount: amt,
        expense_date: formDate,
        category: formCategory,
        notes: formNotes.trim(),
      });
      setSuccessMsg('Expense recorded successfully!');
      handleCloseModal();
      fetchExpenses();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err: any) {
      console.error('Failed to add expense:', err);
      setError(err.response?.data?.message || 'Error saving expense.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteExpense = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this expense record?')) return;
    try {
      await expensesAPI.deleteExpense(id);
      setSuccessMsg('Expense deleted successfully.');
      fetchExpenses();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err: any) {
      console.error('Delete expense error:', err);
      setError(err.response?.data?.message || 'Failed to delete expense.');
    }
  };

  // Find top category
  const topCategory = categoryBreakdown.length > 0
    ? [...categoryBreakdown].sort((a, b) => b.total - a.total)[0]
    : { category: 'None', total: 0 };

  return (
    <Box sx={{ p: 3, maxWidth: 1400, margin: '0 auto' }}>
      {/* Header Bar */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" fontWeight="bold" sx={{ color: 'primary.main', display: 'flex', alignItems: 'center', gap: 1 }}>
            <ExpenseIcon fontSize="large" /> Studio Operating Expenses
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Log daily operating costs, equipment rentals, travel, and track monthly studio expenditure.
          </Typography>
        </Box>
        <Button
          variant="contained"
          color="error"
          startIcon={<AddIcon />}
          onClick={handleOpenModal}
          sx={{ px: 3, py: 1.2, borderRadius: 2, fontWeight: 'bold', boxShadow: 3 }}
        >
          + Record Daily Expense
        </Button>
      </Box>

      {/* Notifications */}
      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
      {successMsg && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccessMsg('')}>{successMsg}</Alert>}

      {/* Month & Year Selection Bar */}
      <Paper sx={{ p: 2, mb: 3, borderRadius: 2, display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
        <Typography variant="subtitle1" fontWeight="bold" sx={{ mr: 1 }}>
          Filter Month:
        </Typography>
        <TextField
          select
          size="small"
          label="Month"
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(Number(e.target.value))}
          sx={{ width: 160 }}
        >
          {[
            { val: 1, label: 'January' },
            { val: 2, label: 'February' },
            { val: 3, label: 'March' },
            { val: 4, label: 'April' },
            { val: 5, label: 'May' },
            { val: 6, label: 'June' },
            { val: 7, label: 'July' },
            { val: 8, label: 'August' },
            { val: 9, label: 'September' },
            { val: 10, label: 'October' },
            { val: 11, label: 'November' },
            { val: 12, label: 'December' },
          ].map((m) => (
            <MenuItem key={m.val} value={m.val}>
              {m.label}
            </MenuItem>
          ))}
        </TextField>

        <TextField
          select
          size="small"
          label="Year"
          value={selectedYear}
          onChange={(e) => setSelectedYear(Number(e.target.value))}
          sx={{ width: 120 }}
        >
          {[2024, 2025, 2026, 2027].map((y) => (
            <MenuItem key={y} value={y}>
              {y}
            </MenuItem>
          ))}
        </TextField>
      </Paper>

      {/* KPI Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={4}>
          <Card sx={{ borderRadius: 3, background: 'linear-gradient(135deg, #FF6B6B 0%, #EE5253 100%)', color: '#fff' }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box>
                  <Typography variant="body2" sx={{ opacity: 0.9 }}>
                    Total Monthly Expenses
                  </Typography>
                  <Typography variant="h3" fontWeight="bold" sx={{ mt: 1 }}>
                    ₹{totalMonthlyExpense.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </Typography>
                </Box>
                <TrendingDownIcon sx={{ fontSize: 50, opacity: 0.8 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={4}>
          <Card sx={{ borderRadius: 3, background: 'linear-gradient(135deg, #48DBFB 0%, #0ABDE3 100%)', color: '#fff' }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box>
                  <Typography variant="body2" sx={{ opacity: 0.9 }}>
                    Highest Expense Category
                  </Typography>
                  <Typography variant="h4" fontWeight="bold" sx={{ mt: 1 }}>
                    {topCategory.category}
                  </Typography>
                  <Typography variant="caption" sx={{ opacity: 0.85 }}>
                    ₹{topCategory.total.toLocaleString('en-IN')} total spent
                  </Typography>
                </Box>
                <CategoryIcon sx={{ fontSize: 50, opacity: 0.8 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={4}>
          <Card sx={{ borderRadius: 3, background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)', color: '#fff' }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box>
                  <Typography variant="body2" sx={{ opacity: 0.9 }}>
                    Total Expense Logs
                  </Typography>
                  <Typography variant="h3" fontWeight="bold" sx={{ mt: 1 }}>
                    {expenses.length}
                  </Typography>
                  <Typography variant="caption" sx={{ opacity: 0.85 }}>
                    Entries for this month
                  </Typography>
                </Box>
                <WalletIcon sx={{ fontSize: 50, opacity: 0.8 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Main Section: Expense List & Category Chart */}
      <Grid container spacing={3}>
        {/* Expenses Table */}
        <Grid item xs={12} lg={8}>
          <Paper sx={{ p: 3, borderRadius: 3 }}>
            <Typography variant="h6" fontWeight="bold" sx={{ mb: 2 }}>
              Daily Expenses Log
            </Typography>
            {loading ? (
              <Box sx={{ textAlign: 'center', py: 4 }}><CircularProgress /></Box>
            ) : expenses.length === 0 ? (
              <Typography color="text.secondary" sx={{ py: 4, textAlign: 'center' }}>
                No expenses logged for this month. Click "+ Record Daily Expense" to add one.
              </Typography>
            ) : (
              <TableContainer>
                <Table size="medium">
                  <TableHead sx={{ backgroundColor: '#F8FAFC' }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 'bold' }}>Date</TableCell>
                      <TableCell sx={{ fontWeight: 'bold' }}>Title / Description</TableCell>
                      <TableCell sx={{ fontWeight: 'bold' }}>Category</TableCell>
                      <TableCell sx={{ fontWeight: 'bold' }} align="right">Amount (₹)</TableCell>
                      <TableCell sx={{ fontWeight: 'bold' }} align="center">Action</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {expenses.map((exp: any) => (
                      <TableRow key={exp.id} hover>
                        <TableCell>{exp.expense_date}</TableCell>
                        <TableCell>
                          <Typography fontWeight="600">{exp.title}</Typography>
                          {exp.notes && (
                            <Typography variant="caption" color="text.secondary" display="block">
                              {exp.notes}
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          <Chip label={exp.category || 'General'} size="small" color="primary" variant="outlined" />
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 'bold', color: 'error.main' }}>
                          ₹{parseFloat(exp.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </TableCell>
                        <TableCell align="center">
                          <IconButton color="error" size="small" onClick={() => handleDeleteExpense(exp.id)}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Paper>
        </Grid>

        {/* Category Distribution Chart */}
        <Grid item xs={12} lg={4}>
          <Paper sx={{ p: 3, borderRadius: 3, height: '100%' }}>
            <Typography variant="h6" fontWeight="bold" sx={{ mb: 2 }}>
              Expenses by Category
            </Typography>
            <Divider sx={{ mb: 2 }} />
            {categoryBreakdown.length === 0 ? (
              <Typography color="text.secondary" align="center" sx={{ py: 6 }}>
                No data available for chart.
              </Typography>
            ) : (
              <Box sx={{ width: '100%', height: 320 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown}
                      dataKey="total"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      outerRadius={95}
                      label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                    >
                      {categoryBreakdown.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: any) => [`₹${Number(value).toLocaleString('en-IN')}`, 'Amount']} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </Box>
            )}
          </Paper>
        </Grid>
      </Grid>

      {/* Add Expense Modal */}
      <Dialog open={openModal} onClose={handleCloseModal} maxWidth="sm" fullWidth>
        <form onSubmit={handleCreateExpense}>
          <DialogTitle sx={{ fontWeight: 'bold', color: 'error.main' }}>
            + Record New Daily Expense
          </DialogTitle>
          <DialogContent dividers>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  required
                  label="Expense Title / Description"
                  placeholder="e.g. Lens Rental, Travel Allowance, Assistant Fee"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  required
                  type="number"
                  label="Amount (₹)"
                  placeholder="e.g. 2500"
                  value={formAmount}
                  onChange={(e) => setFormAmount(e.target.value)}
                  inputProps={{ step: '0.01', min: '0' }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  required
                  type="date"
                  label="Expense Date"
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  select
                  fullWidth
                  required
                  label="Category"
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                >
                  {CATEGORIES.map((cat) => (
                    <MenuItem key={cat} value={cat}>
                      {cat}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  multiline
                  rows={2}
                  label="Notes / Vendor Details (Optional)"
                  placeholder="Additional remarks or vendor invoice details"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={handleCloseModal} color="inherit">
              Cancel
            </Button>
            <Button type="submit" variant="contained" color="error" disabled={submitting}>
              {submitting ? 'Saving...' : 'Save Expense'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
};
