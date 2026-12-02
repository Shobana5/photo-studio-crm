import React, { useEffect, useState } from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
  Alert,
  Divider,
} from '@mui/material';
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
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { api } from '../services/api';

const COLORS = ['#4F46E5', '#10B981', '#EC4899', '#F59E0B', '#3B82F6', '#8B5CF6', '#64748B'];

export const Reports: React.FC = () => {
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [reportData, setReportData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchReports = async () => {
    try {
      setLoading(true);
      const res = await api.get('/reports', { params: { year: selectedYear } });
      setReportData(res.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load business reports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [selectedYear]);

  const formatINR = (val: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress size={40} />
      </Box>
    );
  }

  if (error || !reportData) {
    return (
      <Alert severity="error" sx={{ my: 3 }}>
        {error || 'Failed to render report.'}
      </Alert>
    );
  }

  const { summary, charts } = reportData;

  return (
    <Box sx={{ pb: 6 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700, color: '#0F172A' }}>
            Financial & Business Reports
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Revenue turnover calculated from actual transaction payment dates (Rule 17).
          </Typography>
        </Box>

        <FormControl size="small" sx={{ minWidth: 160, bgcolor: '#FFFFFF', borderRadius: 2 }}>
          <InputLabel>Select Year</InputLabel>
          <Select
            value={selectedYear}
            label="Select Year"
            onChange={(e) => setSelectedYear(Number(e.target.value))}
          >
            <MenuItem value={2026}>Year 2026</MenuItem>
            <MenuItem value={2025}>Year 2025</MenuItem>
            <MenuItem value={2024}>Year 2024</MenuItem>
          </Select>
        </FormControl>
      </Box>

      {/* Summary KPI Cards */}
      <Grid container spacing={2.5} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={2.4}>
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Total Orders Booked
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, color: '#4F46E5' }}>
                {summary.totalOrders}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                For {selectedYear}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={2.4}>
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Shoots Completed
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, color: '#10B981' }}>
                {summary.completedEvents}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Delivered / Completed
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={2.4}>
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Upcoming Shoots
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, color: '#3B82F6' }}>
                {summary.upcomingEvents}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Confirmed bookings
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={2.4}>
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Actual Revenue Received
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 700, color: '#10B981' }}>
                {formatINR(summary.totalRevenueReceived)}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Paid in {selectedYear}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={2.4}>
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Outstanding Balance
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 700, color: '#EF4444' }}>
                {formatINR(summary.outstandingBalance)}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Pending collection
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Reports Charts */}
      <Grid container spacing={3}>
        {/* Monthly Orders Chart */}
        <Grid item xs={12} md={6}>
          <Card sx={{ p: 2.5 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
              Monthly Orders & Bookings ({selectedYear})
            </Typography>
            <Box sx={{ width: '100%', height: 320 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.monthlyOrders}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} />
                  <RechartsTooltip />
                  <Bar dataKey="events" name="Orders Booked" fill="#4F46E5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </Card>
        </Grid>

        {/* Monthly Revenue Chart */}
        <Grid item xs={12} md={6}>
          <Card sx={{ p: 2.5 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>
              Monthly Revenue Turnover ({selectedYear})
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 2 }}>
              Calculated on transaction payment dates (Rule 17)
            </Typography>
            <Box sx={{ width: '100%', height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={charts.monthlyRevenue}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tickFormatter={(v) => `₹${v / 1000}k`} />
                  <RechartsTooltip formatter={(val: any) => [formatINR(val), 'Revenue']} />
                  <Line type="monotone" dataKey="revenue" name="Revenue Received" stroke="#10B981" strokeWidth={3} dot={{ r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
            </Box>
          </Card>
        </Grid>

        {/* Event Type Distribution Pie Chart */}
        <Grid item xs={12} md={6}>
          <Card sx={{ p: 2.5 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
              Bookings Distribution by Event Type
            </Typography>
            <Box sx={{ width: '100%', height: 320, display: 'flex', justifyContent: 'center' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.eventTypeDistribution}
                    dataKey="count"
                    nameKey="type"
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    label={(entry) => `${entry.type} (${entry.count})`}
                  >
                    {charts.eventTypeDistribution.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </Box>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};
