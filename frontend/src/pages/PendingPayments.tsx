import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
  Alert,
  IconButton,
  Tooltip,
} from '@mui/material';
import { Payments as PaymentIcon, Visibility as ViewIcon } from '@mui/icons-material';
import { EventBooking, PaymentStatus } from '../types';
import { api } from '../services/api';

export const PendingPayments: React.FC = () => {
  const navigate = useNavigate();
  const [events, setEvents] = useState<EventBooking[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('Pending');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchPendingEvents = async () => {
    try {
      setLoading(true);
      const res = await api.get('/events');
      let data: EventBooking[] = res.data.events;

      if (filterStatus) {
        if (filterStatus === 'PendingAll') {
          data = data.filter((e) => e.balance > 0);
        } else {
          data = data.filter((e) => e.payment_status.toLowerCase() === filterStatus.toLowerCase());
        }
      }

      setEvents(data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch pending payments.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPendingEvents();
  }, [filterStatus]);

  const formatINR = (val: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

  const getChip = (status: PaymentStatus) => {
    switch (status) {
      case 'Fully Paid':
        return <Chip label="Fully Paid" className="chip-fully-paid" size="small" />;
      case 'Partially Paid':
        return <Chip label="Partially Paid" className="chip-partially-paid" size="small" />;
      case 'Overdue':
        return <Chip label="Overdue" className="chip-overdue" size="small" />;
      default:
        return <Chip label="Pending" className="chip-pending" size="small" />;
    }
  };

  const totalOutstanding = events.reduce((sum, e) => sum + e.balance, 0);

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700, color: '#0F172A' }}>
            Pending Payments Ledger
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Monitor outstanding client balances, overdue accounts, and quick payment collection.
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Box sx={{ p: 1.5, bgcolor: '#FEF2F2', borderRadius: 2, border: '1px solid #FCA5A5' }}>
            <Typography variant="caption" sx={{ color: '#991B1B', display: 'block' }}>
              Filtered Outstanding Balance
            </Typography>
            <Typography variant="h6" sx={{ color: '#DC2626', fontWeight: 700, lineHeight: 1 }}>
              {formatINR(totalOutstanding)}
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* Filter Control */}
      <Card sx={{ p: 2, mb: 3 }}>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          <FormControl size="small" sx={{ minWidth: 240 }}>
            <InputLabel>Filter Payment Status</InputLabel>
            <Select
              value={filterStatus}
              label="Filter Payment Status"
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <MenuItem value="PendingAll">All Unpaid Events (Balance &gt; 0)</MenuItem>
              <MenuItem value="Pending">Pending (No Payment Received)</MenuItem>
              <MenuItem value="Partially Paid">Partially Paid</MenuItem>
              <MenuItem value="Overdue">Overdue</MenuItem>
              <MenuItem value="Fully Paid">Fully Paid</MenuItem>
            </Select>
          </FormControl>
        </Box>
      </Card>

      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Customer Name</TableCell>
                <TableCell>Event Name & Date</TableCell>
                <TableCell>Delivery Date</TableCell>
                <TableCell>Total Amount</TableCell>
                <TableCell>Amount Paid</TableCell>
                <TableCell>Balance Due</TableCell>
                <TableCell>Payment Status</TableCell>
                <TableCell align="center">Action</TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                    <CircularProgress />
                  </TableCell>
                </TableRow>
              ) : events.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 6, color: 'text.secondary' }}>
                    No events match the selected payment status filter.
                  </TableCell>
                </TableRow>
              ) : (
                events.map((ev) => (
                  <TableRow key={ev.id} hover>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {ev.customer_name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {ev.customer_phone}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {ev.event_name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {ev.event_date}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ color: '#4F46E5', fontWeight: 600 }}>{ev.delivery_date}</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{formatINR(ev.total_amount)}</TableCell>
                    <TableCell sx={{ color: '#10B981', fontWeight: 600 }}>{formatINR(ev.amount_paid)}</TableCell>
                    <TableCell sx={{ color: ev.balance > 0 ? '#EF4444' : '#64748B', fontWeight: 700 }}>
                      {formatINR(ev.balance)}
                    </TableCell>
                    <TableCell>{getChip(ev.payment_status)}</TableCell>
                    <TableCell align="center">
                      <Button
                        size="small"
                        variant="contained"
                        color="success"
                        startIcon={<PaymentIcon />}
                        onClick={() => navigate(`/events/${ev.id}`)}
                      >
                        Manage & Pay
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
    </Box>
  );
};
