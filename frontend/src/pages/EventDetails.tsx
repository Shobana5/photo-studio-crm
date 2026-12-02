import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Button,
  Chip,
  Divider,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material';
import {
  ArrowBack as BackIcon,
  Person as CustomerIcon,
  Event as EventIcon,
  Inventory as PackageIcon,
  Payments as PaymentIcon,
  LocalShipping as DeliveryIcon,
  History as HistoryIcon,
  EditCalendar as EditDateIcon,
} from '@mui/icons-material';
import { EventBooking, PaymentTransaction, DeliveryDateHistory, EventStatus } from '../types';
import { api } from '../services/api';

const EVENT_STATUSES: EventStatus[] = [
  'Inquiry',
  'Confirmed',
  'Upcoming',
  'Shoot Completed',
  'Editing',
  'Ready for Delivery',
  'Delivered',
  'Cancelled',
];

export const EventDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [event, setEvent] = useState<EventBooking | null>(null);
  const [payments, setPayments] = useState<PaymentTransaction[]>([]);
  const [deliveryHistory, setDeliveryHistory] = useState<DeliveryDateHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Status Change State
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Dialog States
  const [openPaymentModal, setOpenPaymentModal] = useState(false);
  const [openDeliveryModal, setOpenDeliveryModal] = useState(false);

  // Payment Form
  const [payAmount, setPayAmount] = useState<number | ''>('');
  const [payDate, setPayDate] = useState(new Date().toISOString().split('T')[0]);
  const [payMethod, setPayMethod] = useState('Bank Transfer');
  const [payNotes, setPayNotes] = useState('');

  // Delivery Form
  const [newDeliveryDate, setNewDeliveryDate] = useState('');
  const [deliveryReason, setDeliveryReason] = useState('');
  const [modalError, setModalError] = useState('');

  const fetchEventDetails = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/events/${id}`);
      setEvent(res.data.event);
      setPayments(res.data.payments || []);
      setDeliveryHistory(res.data.deliveryHistory || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load booking details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEventDetails();
  }, [id]);

  const handleStatusChange = async (newStatus: EventStatus) => {
    if (!event) return;
    try {
      setUpdatingStatus(true);
      await api.put(`/events/${event.id}`, {
        ...event,
        status: newStatus,
      });
      setEvent({ ...event, status: newStatus });
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update status.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleRecordPayment = async () => {
    if (!event) return;
    setModalError('');
    if (!payAmount || payAmount <= 0) return setModalError('Rule 3: Payment amount must be greater than zero.');

    try {
      await api.post(`/events/${event.id}/payments`, {
        amount: Number(payAmount),
        payment_date: payDate,
        payment_method: payMethod,
        notes: payNotes,
      });

      setOpenPaymentModal(false);
      setPayAmount('');
      setPayNotes('');
      fetchEventDetails();
    } catch (err: any) {
      setModalError(err.response?.data?.message || 'Failed to record payment.');
    }
  };

  const handleUpdateDeliveryDate = async () => {
    if (!event) return;
    setModalError('');
    if (!newDeliveryDate) return setModalError('Rule 7: Delivery date is mandatory.');
    if (!deliveryReason.trim()) return setModalError('Rule 8: Reason for changing delivery date is required.');

    try {
      await api.put(`/events/${event.id}/delivery-date`, {
        delivery_date: newDeliveryDate,
        reason: deliveryReason,
      });

      setOpenDeliveryModal(false);
      setNewDeliveryDate('');
      setDeliveryReason('');
      fetchEventDetails();
    } catch (err: any) {
      setModalError(err.response?.data?.message || 'Failed to update delivery date.');
    }
  };

  const formatINR = (val: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress size={40} />
      </Box>
    );
  }

  if (error || !event) {
    return (
      <Alert severity="error" sx={{ my: 3 }}>
        {error || 'Booking not found.'}
      </Alert>
    );
  }

  return (
    <Box sx={{ pb: 6 }}>
      {/* Header Bar */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
        <Button startIcon={<BackIcon />} onClick={() => navigate('/events')}>
          Back to Events List
        </Button>
        <Box sx={{ display: 'flex', gap: 1.5 }}>
          {event.balance > 0 && (
            <Button
              variant="contained"
              color="success"
              startIcon={<PaymentIcon />}
              onClick={() => {
                setPayAmount(event.balance);
                setOpenPaymentModal(true);
              }}
            >
              Record Payment
            </Button>
          )}
          <Button
            variant="outlined"
            color="primary"
            startIcon={<EditDateIcon />}
            onClick={() => {
              setNewDeliveryDate(event.delivery_date);
              setOpenDeliveryModal(true);
            }}
          >
            Change Delivery Date
          </Button>
        </Box>
      </Box>

      {/* Main Title & Status Bar */}
      <Card sx={{ p: 3, mb: 4, background: 'linear-gradient(135deg, #1E1B4B 0%, #312E81 100%)', color: '#FFFFFF' }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={8}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
              <Typography variant="h4" sx={{ fontWeight: 700, color: '#FFFFFF' }}>
                {event.event_name}
              </Typography>
              <Chip label={`#${event.id}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: '#FFF' }} />
            </Box>

            <Typography variant="subtitle1" sx={{ color: '#CBD5E1', mb: 1 }}>
              Customer: <strong>{event.customer_name}</strong> ({event.customer_phone})
            </Typography>

            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              <Typography variant="body2" sx={{ color: '#E2E8F0' }}>
                Event Date: <strong>{event.event_date}</strong>
              </Typography>
              <Typography variant="body2" sx={{ color: '#F472B6', fontWeight: 600 }}>
                Delivery Date: <strong>{event.delivery_date}</strong>
              </Typography>
            </Box>
          </Grid>

          <Grid item xs={12} md={4} sx={{ textAlign: { md: 'right' } }}>
            <Typography variant="caption" sx={{ color: '#94A3B8', display: 'block', mb: 0.5 }}>
              Current Event Workflow Status
            </Typography>
            <FormControl size="small" sx={{ minWidth: 180, bgcolor: '#FFFFFF', borderRadius: 2 }}>
              <Select
                value={event.status}
                onChange={(e) => handleStatusChange(e.target.value as EventStatus)}
                disabled={updatingStatus}
              >
                {EVENT_STATUSES.map((st) => (
                  <MenuItem key={st} value={st}>
                    {st}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Card>

      <Grid container spacing={3}>
        {/* Customer & Event Details */}
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1, color: '#4F46E5' }}>
                <CustomerIcon /> Customer Information
              </Typography>
              <Divider sx={{ mb: 2 }} />

              <Grid container spacing={1.5}>
                <Grid item xs={4}>
                  <Typography variant="body2" color="text.secondary">Name:</Typography>
                </Grid>
                <Grid item xs={8}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{event.customer_name}</Typography>
                </Grid>

                <Grid item xs={4}>
                  <Typography variant="body2" color="text.secondary">Phone:</Typography>
                </Grid>
                <Grid item xs={8}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{event.customer_phone}</Typography>
                </Grid>

                <Grid item xs={4}>
                  <Typography variant="body2" color="text.secondary">Email:</Typography>
                </Grid>
                <Grid item xs={8}>
                  <Typography variant="body2">{event.customer_email || '—'}</Typography>
                </Grid>

                <Grid item xs={4}>
                  <Typography variant="body2" color="text.secondary">Address:</Typography>
                </Grid>
                <Grid item xs={8}>
                  <Typography variant="body2">{event.customer_address || '—'}</Typography>
                </Grid>
              </Grid>

              <Typography variant="h6" sx={{ mt: 4, mb: 2, display: 'flex', alignItems: 'center', gap: 1, color: '#4F46E5' }}>
                <EventIcon /> Event & Booking Info
              </Typography>
              <Divider sx={{ mb: 2 }} />

              <Grid container spacing={1.5}>
                <Grid item xs={4}>
                  <Typography variant="body2" color="text.secondary">Event Type:</Typography>
                </Grid>
                <Grid item xs={8}>
                  <Chip label={event.event_type} size="small" />
                </Grid>

                <Grid item xs={4}>
                  <Typography variant="body2" color="text.secondary">Venue Location:</Typography>
                </Grid>
                <Grid item xs={8}>
                  <Typography variant="body2">{event.location || 'Not specified'}</Typography>
                </Grid>

                <Grid item xs={4}>
                  <Typography variant="body2" color="text.secondary">Duration:</Typography>
                </Grid>
                <Grid item xs={8}>
                  <Typography variant="body2">{event.number_of_days} Day(s)</Typography>
                </Grid>

                <Grid item xs={4}>
                  <Typography variant="body2" color="text.secondary">Shooting Hours:</Typography>
                </Grid>
                <Grid item xs={8}>
                  <Typography variant="body2">
                    {event.start_time || '—'} to {event.end_time || '—'}
                  </Typography>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Financial & Delivery Details */}
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1, color: '#10B981' }}>
                <PaymentIcon /> Financial & Payment Overview
              </Typography>
              <Divider sx={{ mb: 2 }} />

              <Box sx={{ p: 2, bgcolor: '#F8FAFC', borderRadius: 2, mb: 2 }}>
                <Grid container spacing={2}>
                  <Grid item xs={4}>
                    <Typography variant="caption" color="text.secondary">Total Amount</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>{formatINR(event.total_amount)}</Typography>
                  </Grid>
                  <Grid item xs={4}>
                    <Typography variant="caption" color="text.secondary">Amount Paid</Typography>
                    <Typography variant="h6" sx={{ color: '#10B981', fontWeight: 700 }}>
                      {formatINR(event.amount_paid)}
                    </Typography>
                  </Grid>
                  <Grid item xs={4}>
                    <Typography variant="caption" color="text.secondary">Balance Due</Typography>
                    <Typography variant="h6" sx={{ color: event.balance > 0 ? '#EF4444' : '#64748B', fontWeight: 700 }}>
                      {formatINR(event.balance)}
                    </Typography>
                  </Grid>
                </Grid>
              </Box>

              <Typography variant="h6" sx={{ mt: 3, mb: 2, display: 'flex', alignItems: 'center', gap: 1, color: '#EC4899' }}>
                <PackageIcon /> Package Details
              </Typography>
              <Divider sx={{ mb: 2 }} />

              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {event.package_name || 'Custom Package'}
              </Typography>

              <Typography variant="h6" sx={{ mt: 3, mb: 2, display: 'flex', alignItems: 'center', gap: 1, color: '#3B82F6' }}>
                <DeliveryIcon /> Delivery Information
              </Typography>
              <Divider sx={{ mb: 2 }} />

              <Typography variant="body2">
                Mandatory Delivery Target Date: <strong>{event.delivery_date}</strong>
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Payment History Ledger Table */}
        <Grid item xs={12}>
          <Card sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 700 }}>
              Payment Transaction Ledger
            </Typography>
            <TableContainer component={Paper} variant="outlined">
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Transaction ID</TableCell>
                    <TableCell>Payment Date</TableCell>
                    <TableCell>Payment Method</TableCell>
                    <TableCell>Amount Received</TableCell>
                    <TableCell>Notes</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {payments.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                        No payments recorded yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    payments.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell sx={{ fontWeight: 600 }}>#{p.id}</TableCell>
                        <TableCell>{p.payment_date}</TableCell>
                        <TableCell>
                          <Chip label={p.payment_method} size="small" variant="outlined" />
                        </TableCell>
                        <TableCell sx={{ color: '#10B981', fontWeight: 700 }}>{formatINR(p.amount)}</TableCell>
                        <TableCell>{p.notes || '—'}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>
        </Grid>

        {/* Delivery Date Audit Trail History */}
        <Grid item xs={12}>
          <Card sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
              <HistoryIcon /> Delivery Date History Audit Log
            </Typography>
            <TableContainer component={Paper} variant="outlined">
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Old Delivery Date</TableCell>
                    <TableCell>New Rescheduled Date</TableCell>
                    <TableCell>Reason for Rescheduling</TableCell>
                    <TableCell>Logged Timestamp</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {deliveryHistory.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                        No delivery date changes recorded.
                      </TableCell>
                    </TableRow>
                  ) : (
                    deliveryHistory.map((h) => (
                      <TableRow key={h.id}>
                        <TableCell sx={{ textDecoration: 'line-through', color: '#64748B' }}>
                          {h.old_delivery_date}
                        </TableCell>
                        <TableCell sx={{ fontWeight: 700, color: '#4F46E5' }}>{h.new_delivery_date}</TableCell>
                        <TableCell sx={{ fontWeight: 500 }}>{h.reason}</TableCell>
                        <TableCell sx={{ color: 'text.secondary', fontSize: 12 }}>{h.changed_at}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>
        </Grid>
      </Grid>

      {/* RECORD PAYMENT MODAL */}
      <Dialog open={openPaymentModal} onClose={() => setOpenPaymentModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Record Payment Transaction</DialogTitle>
        <DialogContent dividers>
          {modalError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {modalError}
            </Alert>
          )}

          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                required
                type="number"
                label="Payment Amount (₹)"
                helperText={`Balance: ${formatINR(event.balance)}`}
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value !== '' ? Number(e.target.value) : '')}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                required
                type="date"
                label="Payment Date"
                InputLabelProps={{ shrink: true }}
                value={payDate}
                onChange={(e) => setPayDate(e.target.value)}
              />
            </Grid>

            <Grid item xs={12}>
              <FormControl fullWidth required>
                <InputLabel>Payment Method</InputLabel>
                <Select
                  value={payMethod}
                  label="Payment Method"
                  onChange={(e) => setPayMethod(e.target.value)}
                >
                  <MenuItem value="Bank Transfer">Bank Transfer</MenuItem>
                  <MenuItem value="UPI">UPI / GPay / PhonePe</MenuItem>
                  <MenuItem value="Cash">Cash</MenuItem>
                  <MenuItem value="Credit Card">Credit Card</MenuItem>
                  <MenuItem value="Cheque">Cheque</MenuItem>
                  <MenuItem value="Other">Other</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={2}
                label="Payment Notes"
                value={payNotes}
                onChange={(e) => setPayNotes(e.target.value)}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setOpenPaymentModal(false)}>Cancel</Button>
          <Button variant="contained" color="success" onClick={handleRecordPayment}>
            Submit Payment
          </Button>
        </DialogActions>
      </Dialog>

      {/* CHANGE DELIVERY DATE MODAL */}
      <Dialog open={openDeliveryModal} onClose={() => setOpenDeliveryModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Reschedule Delivery Date</DialogTitle>
        <DialogContent dividers>
          {modalError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {modalError}
            </Alert>
          )}

          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                required
                type="date"
                label="New Delivery Date"
                InputLabelProps={{ shrink: true }}
                value={newDeliveryDate}
                onChange={(e) => setNewDeliveryDate(e.target.value)}
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                required
                multiline
                rows={3}
                label="Reason for Rescheduling"
                placeholder="e.g. Pending client payment"
                helperText="Rule 8: Reason will be saved in Delivery Date History"
                value={deliveryReason}
                onChange={(e) => setDeliveryReason(e.target.value)}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setOpenDeliveryModal(false)}>Cancel</Button>
          <Button variant="contained" color="primary" onClick={handleUpdateDeliveryDate}>
            Save Rescheduled Date
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
