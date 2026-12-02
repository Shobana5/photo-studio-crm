import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Box,
  Card,
  Typography,
  Button,
  TextField,
  InputAdornment,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Chip,
  IconButton,
  Tooltip,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  Alert,
  CircularProgress,
} from '@mui/material';
import {
  Search as SearchIcon,
  Add as AddIcon,
  Visibility as ViewIcon,
  Edit as EditIcon,
  Payments as PaymentIcon,
  EditCalendar as DeliveryIcon,
  Cancel as CancelIcon,
  FilterAlt as FilterIcon,
  Warning as ConflictIcon,
} from '@mui/icons-material';
import { EventBooking, Customer, Package, EventStatus, PaymentStatus } from '../types';
import { api } from '../services/api';

const EVENT_TYPES = [
  'Wedding',
  'Engagement',
  'Birthday',
  'Baby Shoot',
  'Maternity Shoot',
  'Pre-Wedding',
  'Reception',
  'Corporate Event',
  'Outdoor Shoot',
  'Other',
];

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

export const EventsList: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [events, setEvents] = useState<EventBooking[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  // Pagination
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Dialog States
  const [openCreateModal, setOpenCreateModal] = useState(false);
  const [openPaymentModal, setOpenPaymentModal] = useState(false);
  const [openDeliveryModal, setOpenDeliveryModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<EventBooking | null>(null);

  // Form States for New Event
  const [formCustomerId, setFormCustomerId] = useState<number | ''>('');
  const [formPackageId, setFormPackageId] = useState<number | ''>('');
  const [formEventName, setFormEventName] = useState('');
  const [formEventType, setFormEventType] = useState('Wedding');
  const [formCustomEventType, setFormCustomEventType] = useState('');
  const [formEventDate, setFormEventDate] = useState('');
  const [formTimeSlot, setFormTimeSlot] = useState('Morning');
  const [formStartTime, setFormStartTime] = useState('');
  const [formEndTime, setFormEndTime] = useState('');
  const [formLocation, setFormLocation] = useState('');
  const [formNumDays, setFormNumDays] = useState(1);
  const [formTotalAmount, setFormTotalAmount] = useState<number | ''>('');
  const [formAmountDueDate, setFormAmountDueDate] = useState('');
  const [formDeliveryDate, setFormDeliveryDate] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formAdvancePayment, setFormAdvancePayment] = useState<number | ''>('');
  const [formPaymentMethod, setFormPaymentMethod] = useState('Cash');

  // Conflict warning modal state
  const [conflictWarning, setConflictWarning] = useState<string | null>(null);
  const [conflictList, setConflictList] = useState<any[]>([]);

  // Payment Modal state
  const [payAmount, setPayAmount] = useState<number | ''>('');
  const [payDate, setPayDate] = useState(new Date().toISOString().split('T')[0]);
  const [payMethod, setPayMethod] = useState('Bank Transfer');
  const [payNotes, setPayNotes] = useState('');
  const [modalError, setModalError] = useState('');

  // Delivery Modal state
  const [newDeliveryDate, setNewDeliveryDate] = useState('');
  const [deliveryReason, setDeliveryReason] = useState('');

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (search) params.q = search;
      if (statusFilter) params.status = statusFilter;
      if (paymentStatusFilter) params.paymentStatus = paymentStatusFilter;
      if (typeFilter) params.eventType = typeFilter;

      const res = await api.get('/events', { params });
      setEvents(res.data.events);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch events.');
    } finally {
      setLoading(false);
    }
  };

  const fetchDependencies = async () => {
    try {
      const [custRes, pkgRes] = await Promise.all([
        api.get('/customers'),
        api.get('/packages?activeOnly=true'),
      ]);
      setCustomers(custRes.data.customers);
      setPackages(pkgRes.data.packages);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchEvents();
    fetchDependencies();

    if (searchParams.get('action') === 'new') {
      setOpenCreateModal(true);
    }
  }, [search, statusFilter, paymentStatusFilter, typeFilter]);

  const handlePackageSelect = (pkgId: number | '') => {
    setFormPackageId(pkgId);
    if (pkgId !== '') {
      const selected = packages.find((p) => p.id === pkgId);
      if (selected) {
        setFormTotalAmount(selected.price);
      }
    }
  };

  const handleCreateSubmit = async (overrideConflict = false) => {
    setModalError('');
    setConflictWarning(null);

    const eventTypeFinal = formEventType === 'Other' ? formCustomEventType : formEventType;

    if (!formCustomerId) return setModalError('Please select a customer.');
    if (!formEventName.trim()) return setModalError('Please enter an event name.');
    if (!formEventDate) return setModalError('Please select the event date.');
    if (!formDeliveryDate) return setModalError('Rule 7: Delivery date is mandatory.');
    if (formDeliveryDate < formEventDate) return setModalError('Rule 1: Delivery date cannot be before the event date.');
    if (formTotalAmount === '' || formTotalAmount < 0) return setModalError('Rule 2: Total amount cannot be negative.');

    try {
      await api.post('/events', {
        customer_id: formCustomerId,
        package_id: formPackageId || null,
        event_name: formEventName,
        event_type: eventTypeFinal,
        event_date: formEventDate,
        time_slot: formTimeSlot,
        start_time: formStartTime || null,
        end_time: formEndTime || null,
        location: formLocation,
        number_of_days: formNumDays,
        total_amount: Number(formTotalAmount),
        amount_due_date: formAmountDueDate || null,
        delivery_date: formDeliveryDate,
        notes: formNotes,
        advance_payment: formAdvancePayment !== '' ? Number(formAdvancePayment) : 0,
        payment_method: formPaymentMethod,
        override_conflict: overrideConflict,
      });

      setOpenCreateModal(false);
      resetCreateForm();
      fetchEvents();
    } catch (err: any) {
      if (err.response?.status === 409 && err.response?.data?.hasConflict) {
        setConflictWarning(err.response.data.message);
        setConflictList(err.response.data.conflicts || []);
      } else {
        setModalError(err.response?.data?.message || 'Failed to create booking.');
      }
    }
  };

  const resetCreateForm = () => {
    setFormCustomerId('');
    setFormPackageId('');
    setFormEventName('');
    setFormEventType('Wedding');
    setFormCustomEventType('');
    setFormEventDate('');
    setFormTimeSlot('Morning');
    setFormStartTime('');
    setFormEndTime('');
    setFormDeliveryDate('');
    setFormAmountDueDate('');
    setFormLocation('');
    setFormTotalAmount('');
    setFormAdvancePayment('');
    setFormNotes('');
    setConflictWarning(null);
    setModalError('');
  };

  const handleRecordPayment = async () => {
    if (!selectedEvent) return;
    setModalError('');
    if (!payAmount || payAmount <= 0) return setModalError('Rule 3: Payment amount must be greater than zero.');

    try {
      await api.post(`/events/${selectedEvent.id}/payments`, {
        amount: Number(payAmount),
        payment_date: payDate,
        payment_method: payMethod,
        notes: payNotes,
      });

      setOpenPaymentModal(false);
      setSelectedEvent(null);
      setPayAmount('');
      setPayNotes('');
      fetchEvents();
    } catch (err: any) {
      setModalError(err.response?.data?.message || 'Failed to record payment.');
    }
  };

  const handleUpdateDeliveryDate = async () => {
    if (!selectedEvent) return;
    setModalError('');
    if (!newDeliveryDate) return setModalError('Rule 7: Delivery date is mandatory.');
    if (!deliveryReason.trim()) return setModalError('Rule 8: Reason for changing delivery date is required.');

    try {
      await api.put(`/events/${selectedEvent.id}/delivery-date`, {
        delivery_date: newDeliveryDate,
        reason: deliveryReason,
      });

      setOpenDeliveryModal(false);
      setSelectedEvent(null);
      setNewDeliveryDate('');
      setDeliveryReason('');
      fetchEvents();
    } catch (err: any) {
      setModalError(err.response?.data?.message || 'Failed to update delivery date.');
    }
  };

  const formatINR = (val: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

  const getPaymentChip = (status: PaymentStatus) => {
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

  return (
    <Box>
      {/* Title & Action */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700, color: '#0F172A' }}>
            Events & Bookings Manager
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage photo shoot schedules, packages, delivery dates, and payments.
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => {
            resetCreateForm();
            setOpenCreateModal(true);
          }}
        >
          Create Booking
        </Button>
      </Box>

      {/* Filter Toolbar */}
      <Card sx={{ p: 2, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} sm={4}>
            <TextField
              fullWidth
              size="small"
              placeholder="Search Customer, Phone, Event Name or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon color="action" />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>

          <Grid item xs={12} sm={2.5}>
            <FormControl fullWidth size="small">
              <InputLabel>Payment Status</InputLabel>
              <Select
                value={paymentStatusFilter}
                label="Payment Status"
                onChange={(e) => setPaymentStatusFilter(e.target.value)}
              >
                <MenuItem value="">All Statuses</MenuItem>
                <MenuItem value="Pending">Pending</MenuItem>
                <MenuItem value="Partially Paid">Partially Paid</MenuItem>
                <MenuItem value="Fully Paid">Fully Paid</MenuItem>
                <MenuItem value="Overdue">Overdue</MenuItem>
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={2.5}>
            <FormControl fullWidth size="small">
              <InputLabel>Event Status</InputLabel>
              <Select
                value={statusFilter}
                label="Event Status"
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <MenuItem value="">All Statuses</MenuItem>
                {EVENT_STATUSES.map((st) => (
                  <MenuItem key={st} value={st}>
                    {st}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={3}>
            <FormControl fullWidth size="small">
              <InputLabel>Event Type</InputLabel>
              <Select
                value={typeFilter}
                label="Event Type"
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <MenuItem value="">All Event Types</MenuItem>
                {EVENT_TYPES.map((t) => (
                  <MenuItem key={t} value={t}>
                    {t}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Card>

      {/* Events Table */}
      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 'bold' }}>Ref #</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Customer</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Event & Slot</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Event Date</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Delivery Date</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Total Amount</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Paid</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Balance</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Payment</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }} align="center">Actions</TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={11} align="center" sx={{ py: 6 }}>
                    <CircularProgress />
                  </TableCell>
                </TableRow>
              ) : events.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={11} align="center" sx={{ py: 6, color: 'text.secondary' }}>
                    No bookings found matching the selected filters.
                  </TableCell>
                </TableRow>
              ) : (
                events
                  .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                  .map((ev) => (
                    <TableRow key={ev.id} hover>
                      <TableCell>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: '#4F46E5', fontSize: '0.8rem' }}>
                          {(ev as any).booking_ref || `#${ev.id}`}
                        </Typography>
                      </TableCell>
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
                        <Box sx={{ display: 'flex', gap: 0.5, mt: 0.5, flexWrap: 'wrap' }}>
                          <Chip label={ev.event_type} size="small" variant="outlined" />
                          {(ev as any).time_slot && <Chip label={(ev as any).time_slot} size="small" color="secondary" variant="outlined" />}
                        </Box>
                      </TableCell>
                      <TableCell sx={{ fontWeight: 500 }}>{ev.event_date}</TableCell>
                      <TableCell sx={{ fontWeight: 500, color: '#4F46E5' }}>{ev.delivery_date}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{formatINR(ev.total_amount)}</TableCell>
                      <TableCell sx={{ color: '#10B981', fontWeight: 600 }}>{formatINR(ev.amount_paid)}</TableCell>
                      <TableCell sx={{ color: ev.balance > 0 ? '#EF4444' : '#64748B', fontWeight: 600 }}>
                        {formatINR(ev.balance)}
                      </TableCell>
                      <TableCell>{getPaymentChip(ev.payment_status)}</TableCell>
                      <TableCell>
                        <Chip
                          label={ev.status}
                          size="small"
                          color={
                            ev.status === 'Delivered'
                              ? 'success'
                              : ev.status === 'Cancelled'
                              ? 'error'
                              : 'primary'
                          }
                        />
                      </TableCell>
                      <TableCell align="center">
                        <Tooltip title="View Details">
                          <IconButton
                            size="small"
                            color="primary"
                            onClick={() => navigate(`/events/${ev.id}`)}
                          >
                            <ViewIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>

                        {ev.balance > 0 && (
                          <Tooltip title="Record Payment">
                            <IconButton
                              size="small"
                              color="success"
                              onClick={() => {
                                setSelectedEvent(ev);
                                setPayAmount(ev.balance);
                                setOpenPaymentModal(true);
                              }}
                            >
                              <PaymentIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}

                        <Tooltip title="Change Delivery Date">
                          <IconButton
                            size="small"
                            color="info"
                            onClick={() => {
                              setSelectedEvent(ev);
                              setNewDeliveryDate(ev.delivery_date);
                              setOpenDeliveryModal(true);
                            }}
                          >
                            <DeliveryIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <TablePagination
          component="div"
          count={events.length}
          page={page}
          onPageChange={(_, newPage) => setPage(newPage)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
        />
      </Card>

      {/* CREATE EVENT MODAL */}
      <Dialog open={openCreateModal} onClose={() => setOpenCreateModal(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, bgcolor: '#F8FAFC' }}>
          Create New Event Booking
        </DialogTitle>
        <DialogContent dividers>
          {modalError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {modalError}
            </Alert>
          )}

          {conflictWarning && (
            <Alert
              severity="warning"
              icon={<ConflictIcon />}
              action={
                <Button color="inherit" size="small" onClick={() => handleCreateSubmit(true)}>
                  Override & Save Anyway
                </Button>
              }
              sx={{ mb: 2 }}
            >
              {conflictWarning}
            </Alert>
          )}

          <Grid container spacing={2.5}>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth required>
                <InputLabel>Select Customer</InputLabel>
                <Select
                  value={formCustomerId}
                  label="Select Customer"
                  onChange={(e) => setFormCustomerId(Number(e.target.value))}
                >
                  {customers.map((c) => (
                    <MenuItem key={c.id} value={c.id}>
                      {c.name} ({c.phone})
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Assign Package</InputLabel>
                <Select
                  value={formPackageId}
                  label="Assign Package"
                  onChange={(e) => handlePackageSelect(e.target.value ? Number(e.target.value) : '')}
                >
                  <MenuItem value="">No Package / Custom Rate</MenuItem>
                  {packages.map((pkg) => (
                    <MenuItem key={pkg.id} value={pkg.id}>
                      {pkg.name} — {formatINR(pkg.price)}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                required
                label="Event Name"
                placeholder="e.g. Priya & Rahul Wedding"
                value={formEventName}
                onChange={(e) => setFormEventName(e.target.value)}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <FormControl fullWidth required>
                <InputLabel>Event Type</InputLabel>
                <Select
                  value={formEventType}
                  label="Event Type"
                  onChange={(e) => setFormEventType(e.target.value)}
                >
                  {EVENT_TYPES.map((t) => (
                    <MenuItem key={t} value={t}>
                      {t}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            {formEventType === 'Other' && (
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  required
                  label="Custom Event Type"
                  value={formCustomEventType}
                  onChange={(e) => setFormCustomEventType(e.target.value)}
                />
              </Grid>
            )}

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                required
                type="date"
                label="Event Date"
                InputLabelProps={{ shrink: true }}
                value={formEventDate}
                onChange={(e) => setFormEventDate(e.target.value)}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                type="number"
                label="Number of Days"
                value={formNumDays}
                onChange={(e) => setFormNumDays(Number(e.target.value))}
              />
            </Grid>

            {/* Time Slot Selection */}
            <Grid item xs={12}>
              <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>📅 Book Time Slot (same date can have Morning + Afternoon + Evening)</Typography>
              <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
                {[{label: '🌅 Morning', value: 'Morning', time: '6am–12pm'}, {label: '☀️ Afternoon', value: 'Afternoon', time: '12pm–5pm'}, {label: '🌇 Evening', value: 'Evening', time: '5pm–10pm'}, {label: '⚙️ Custom Time', value: 'Custom', time: 'Set below'}].map(slot => (
                  <Button
                    key={slot.value}
                    variant={formTimeSlot === slot.value ? 'contained' : 'outlined'}
                    size="small"
                    onClick={() => setFormTimeSlot(slot.value)}
                    sx={{ flexDirection: 'column', py: 1, px: 2, minWidth: 110 }}
                  >
                    <span>{slot.label}</span>
                    <Typography variant="caption" sx={{ opacity: 0.8 }}>{slot.time}</Typography>
                  </Button>
                ))}
              </Box>
            </Grid>

            {formTimeSlot === 'Custom' && (
              <>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth type="time" label="Start Time" InputLabelProps={{ shrink: true }} value={formStartTime} onChange={e => setFormStartTime(e.target.value)} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth type="time" label="End Time" InputLabelProps={{ shrink: true }} value={formEndTime} onChange={e => setFormEndTime(e.target.value)} />
                </Grid>
              </>
            )}

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                required
                type="date"
                label="Delivery Date"
                helperText="Rule 7: Mandatory field"
                InputLabelProps={{ shrink: true }}
                value={formDeliveryDate}
                onChange={(e) => setFormDeliveryDate(e.target.value)}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                type="date"
                label="Amount Due Date"
                helperText="When is the remaining balance due?"
                InputLabelProps={{ shrink: true }}
                value={formAmountDueDate}
                onChange={(e) => setFormAmountDueDate(e.target.value)}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                required
                type="number"
                label="Total Amount (₹)"
                value={formTotalAmount}
                onChange={(e) => setFormTotalAmount(e.target.value !== '' ? Number(e.target.value) : '')}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                type="number"
                label="Advance Payment Received (₹)"
                value={formAdvancePayment}
                onChange={(e) => setFormAdvancePayment(e.target.value !== '' ? Number(e.target.value) : '')}
              />
            </Grid>

            {Number(formAdvancePayment) > 0 && (
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth>
                  <InputLabel>Payment Method</InputLabel>
                  <Select
                    value={formPaymentMethod}
                    label="Payment Method"
                    onChange={(e) => setFormPaymentMethod(e.target.value)}
                  >
                    <MenuItem value="Cash">Cash</MenuItem>
                    <MenuItem value="Bank Transfer">Bank Transfer</MenuItem>
                    <MenuItem value="UPI">UPI</MenuItem>
                    <MenuItem value="Credit Card">Credit Card</MenuItem>
                    <MenuItem value="Cheque">Cheque</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            )}

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Location / Venue"
                value={formLocation}
                onChange={(e) => setFormLocation(e.target.value)}
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={2}
                label="Notes"
                value={formNotes}
                onChange={(e) => setFormNotes(e.target.value)}
              />
            </Grid>
          </Grid>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setOpenCreateModal(false)}>Cancel</Button>
          <Button variant="contained" onClick={() => handleCreateSubmit(false)}>
            Save Booking
          </Button>
        </DialogActions>
      </Dialog>

      {/* RECORD PAYMENT MODAL */}
      <Dialog open={openPaymentModal} onClose={() => setOpenPaymentModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Record Payment Transaction</DialogTitle>
        <DialogContent dividers>
          {modalError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {modalError}
            </Alert>
          )}

          {selectedEvent && (
            <Box sx={{ mb: 3, p: 2, bgcolor: '#F8FAFC', borderRadius: 2 }}>
              <Typography variant="subtitle2">Event: {selectedEvent.event_name}</Typography>
              <Typography variant="body2" color="text.secondary">
                Total Amount: {formatINR(selectedEvent.total_amount)} | Already Paid: {formatINR(selectedEvent.amount_paid)}
              </Typography>
              <Typography variant="body1" sx={{ color: '#EF4444', fontWeight: 700, mt: 0.5 }}>
                Remaining Balance: {formatINR(selectedEvent.balance)}
              </Typography>
            </Box>
          )}

          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                required
                type="number"
                label="Payment Amount (₹)"
                helperText="Rule 4: Cannot exceed balance"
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
                placeholder="Transaction ID, ref number, etc."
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

          {selectedEvent && (
            <Box sx={{ mb: 2 }}>
              <Typography variant="body2" color="text.secondary">
                Current Delivery Date: <strong>{selectedEvent.delivery_date}</strong>
              </Typography>
            </Box>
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
                placeholder="e.g. Pending client payment / Additional album revisions requested"
                helperText="Rule 8: Reason string will be saved permanently in Delivery Date History"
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
