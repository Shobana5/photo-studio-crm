import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  Alert,
  AlertTitle,
  CircularProgress,
  Chip,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  Event as EventIcon,
  Upcoming as UpcomingIcon,
  CheckCircle as CompletedIcon,
  PendingActions as PendingIcon,
  AttachMoney as RevenueIcon,
  AccountBalanceWallet as BalanceIcon,
  CalendarMonth as CalendarIcon,
  Add as AddIcon,
  ArrowForward as ArrowIcon,
  NotificationsActive as AlertIcon,
  PersonAdd as CustomerAddIcon,
  Inventory as PackageAddIcon,
} from '@mui/icons-material';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from 'recharts';
import { DashboardData } from '../types';
import { api } from '../services/api';

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const res = await api.get('/dashboard');
      setData(res.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress size={40} />
      </Box>
    );
  }

  if (error || !data) {
    return (
      <Alert severity="error" sx={{ my: 3 }}>
        {error || 'Failed to render dashboard.'}
      </Alert>
    );
  }

  const formatINR = (val: number) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);
  };

  const { summaryCards, alerts, charts } = data;

  return (
    <Box sx={{ pb: 4 }}>
      {/* Top Banner & Quick Actions */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', md: 'center' },
          gap: 2,
          mb: 3,
        }}
      >
        <Box>
          <Typography variant="h4" sx={{ color: '#0F172A', mb: 0.5 }}>
            Photo Studio Overview
          </Typography>
          <Typography variant="body2" sx={{ color: '#64748B' }}>
            Real-time bookings, delivery reminders, and financial analytics.
          </Typography>
        </Box>

        {/* Quick Actions (Prompt Section 22) */}
        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => navigate('/events?action=new')}
          >
            Add Event
          </Button>
          <Button
            variant="outlined"
            startIcon={<CustomerAddIcon />}
            onClick={() => navigate('/customers?action=new')}
          >
            Add Customer
          </Button>
          <Button
            variant="outlined"
            startIcon={<PackageAddIcon />}
            onClick={() => navigate('/packages?action=new')}
          >
            Add Package
          </Button>
          <Button
            variant="outlined"
            color="error"
            startIcon={<PendingIcon />}
            onClick={() => navigate('/expenses')}
          >
            Studio Expenses
          </Button>
          <Button
            variant="outlined"
            color="secondary"
            startIcon={<PendingIcon />}
            onClick={() => navigate('/payments')}
          >
            Pending Payments
          </Button>
          <Button
            variant="outlined"
            startIcon={<CalendarIcon />}
            onClick={() => navigate('/calendar')}
          >
            Calendar
          </Button>
        </Box>
      </Box>

      {/* Delivery Reminder & Pending Alerts Section (Prompt Section 11 & 21) */}
      {(alerts.deliveryAlerts.length > 0 || alerts.pendingPaymentsCount > 0) && (
        <Box sx={{ mb: 4 }}>
          <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1, color: '#1E1B4B' }}>
            <AlertIcon color="error" /> Studio Alerts & Notifications
          </Typography>

          <Grid container spacing={2}>
            {alerts.deliveryAlerts.map((alert, idx) => (
              <Grid item xs={12} key={idx}>
                <Alert
                  severity={alert.severity}
                  action={
                    <Button
                      color="inherit"
                      size="small"
                      endIcon={<ArrowIcon />}
                      onClick={() => navigate(`/events/${alert.eventId}`)}
                    >
                      View Booking
                    </Button>
                  }
                  sx={{ borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}
                >
                  <AlertTitle sx={{ fontWeight: 700 }}>
                    {alert.type === 'OVERDUE'
                      ? '🔴 Delivery Overdue'
                      : alert.type === 'DUE_TODAY'
                      ? '🔴 Delivery Due Today'
                      : '⚠ Delivery Reminder (10 Days Window)'}
                  </AlertTitle>
                  {alert.message} — Mandatory Delivery Date: <strong>{alert.deliveryDate}</strong>
                </Alert>
              </Grid>
            ))}

            {alerts.pendingPaymentsCount > 0 && (
              <Grid item xs={12}>
                <Alert
                  severity="warning"
                  action={
                    <Button color="inherit" size="small" onClick={() => navigate('/payments')}>
                      Manage Payments
                    </Button>
                  }
                  sx={{ borderRadius: 3 }}
                >
                  <AlertTitle sx={{ fontWeight: 700 }}>Payment Alerts</AlertTitle>
                  <strong>{alerts.pendingPaymentsCount} events</strong> have pending payments totaling{' '}
                  <strong>{formatINR(alerts.totalOutstandingBalance)}</strong> outstanding.
                </Alert>
              </Grid>
            )}
          </Grid>
        </Box>
      )}

      {/* Primary KPI Metrics Cards */}
      <Grid container spacing={2.5} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderLeft: '6px solid #4F46E5' }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" color="text.secondary">Total Booked Events</Typography>
                <EventIcon sx={{ color: '#4F46E5' }} />
              </Box>
              <Typography variant="h4" sx={{ color: '#0F172A', fontWeight: 700 }}>
                {summaryCards.totalEvents}
              </Typography>
              <Typography variant="caption" sx={{ color: '#64748B' }}>
                All active bookings
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderLeft: '6px solid #3B82F6' }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" color="text.secondary">Upcoming Shoots</Typography>
                <UpcomingIcon sx={{ color: '#3B82F6' }} />
              </Box>
              <Typography variant="h4" sx={{ color: '#0F172A', fontWeight: 700 }}>
                {summaryCards.upcomingEvents}
              </Typography>
              <Typography variant="caption" sx={{ color: '#64748B' }}>
                Confirmed / Inquiry
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderLeft: '6px solid #10B981' }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" color="text.secondary">Completed / Delivered</Typography>
                <CompletedIcon sx={{ color: '#10B981' }} />
              </Box>
              <Typography variant="h4" sx={{ color: '#0F172A', fontWeight: 700 }}>
                {summaryCards.completedEvents}
              </Typography>
              <Typography variant="caption" sx={{ color: '#64748B' }}>
                Delivered projects
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderLeft: '6px solid #F59E0B' }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" color="text.secondary">Pending Payments</Typography>
                <PendingIcon sx={{ color: '#F59E0B' }} />
              </Box>
              <Typography variant="h4" sx={{ color: '#0F172A', fontWeight: 700 }}>
                {summaryCards.pendingPaymentsCount}
              </Typography>
              <Typography variant="caption" sx={{ color: '#F59E0B', fontWeight: 600 }}>
                {formatINR(summaryCards.outstandingBalance)} outstanding
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Secondary Financial & Profit Metrics */}
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary" gutterBottom>Month Revenue Received</Typography>
              <Typography variant="h5" sx={{ color: '#4F46E5', fontWeight: 700 }}>
                {formatINR(summaryCards.currentMonthRevenue || 0)}
              </Typography>
              <Typography variant="caption" color="text.secondary">Gross income this month</Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderTop: '4px solid #EF4444' }}>
            <CardContent>
              <Typography variant="body2" color="text.secondary" gutterBottom>Total Monthly Expenses</Typography>
              <Typography variant="h5" sx={{ color: '#EF4444', fontWeight: 700 }}>
                {formatINR((summaryCards as any).currentMonthExpenses || 0)}
              </Typography>
              <Typography variant="caption" color="text.secondary">Operating costs spent</Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderTop: '4px solid #10B981', bgcolor: '#F0FDF4' }}>
            <CardContent>
              <Typography variant="body2" color="text.secondary" gutterBottom>Net Monthly Profit</Typography>
              <Typography variant="h5" sx={{ color: '#047857', fontWeight: 700 }}>
                {formatINR((summaryCards as any).netMonthlyProfit || 0)}
              </Typography>
              <Typography variant="caption" sx={{ color: '#059669', fontWeight: 600 }}>Revenue - Expenses</Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary" gutterBottom>Total Lifetime Revenue</Typography>
              <Typography variant="h5" sx={{ color: '#10B981', fontWeight: 700 }}>
                {formatINR(summaryCards.totalRevenue)}
              </Typography>
              <Typography variant="caption" color="text.secondary">All-time collected cash</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Analytics Charts Section (Prompt Section 3) */}
      <Grid container spacing={3}>
        {/* Monthly Orders Bar Chart */}
        <Grid item xs={12} md={6}>
          <Card sx={{ p: 2 }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 700 }}>
              Monthly Events & Orders Booked
            </Typography>
            <Box sx={{ width: '100%', height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.monthlyEvents}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} />
                  <RechartsTooltip />
                  <Bar dataKey="events" name="Events Booked" fill="#4F46E5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </Card>
        </Grid>

        {/* Monthly Turnover Revenue Line Chart */}
        <Grid item xs={12} md={6}>
          <Card sx={{ p: 2 }}>
            <Typography variant="h6" sx={{ mb: 0.5, fontWeight: 700 }}>
              Monthly Turnover (Actual Revenue Received)
            </Typography>
            <Typography variant="caption" sx={{ color: '#64748B', display: 'block', mb: 2 }}>
              Calculated from actual client payments and transaction dates
            </Typography>
            <Box sx={{ width: '100%', height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={charts.monthlyTurnover}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tickFormatter={(v) => `₹${v / 1000}k`} />
                  <RechartsTooltip formatter={(value: any) => [formatINR(value), 'Revenue']} />
                  <Line type="monotone" dataKey="revenue" name="Revenue Received" stroke="#10B981" strokeWidth={3} dot={{ r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
            </Box>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};
