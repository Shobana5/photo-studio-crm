import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Paper, Chip, Dialog, DialogTitle, DialogContent,
  DialogActions, TextField, MenuItem, IconButton, Alert, CircularProgress,
  Tooltip, Grid,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  PersonAdd as ConvertIcon,
  QuestionAnswer as EnquiryIcon,
} from '@mui/icons-material';
import { api } from '../services/api';

const EVENT_TYPES = ['Wedding', 'Engagement', 'Birthday', 'Maternity', 'Baby Shower', 'Corporate', 'Portrait', 'Other'];
const STATUS_COLORS: Record<string, any> = {
  New: 'info',
  'Follow Up': 'warning',
  Converted: 'success',
  Lost: 'error',
};

const emptyForm = {
  name: '', phone: '', email: '', event_type: '', enquiry_date: new Date().toISOString().split('T')[0],
  expected_event_date: '', budget: '', notes: '', status: 'New',
};

export const Enquiries: React.FC = () => {
  const navigate = useNavigate();
  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [openModal, setOpenModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [submitting, setSubmitting] = useState(false);
  const [convertingId, setConvertingId] = useState<number | null>(null);

  const fetchEnquiries = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (filterStatus) params.status = filterStatus;
      const res = await api.get('/enquiries', { params });
      setEnquiries(res.data);
    } catch (e: any) {
      setError(e.response?.data?.message || 'Failed to load enquiries.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchEnquiries(); }, [filterStatus]);

  const handleOpen = (enq?: any) => {
    if (enq) {
      setEditingId(enq.id);
      setForm({
        name: enq.name || '', phone: enq.phone || '', email: enq.email || '',
        event_type: enq.event_type || '', enquiry_date: enq.enquiry_date || '',
        expected_event_date: enq.expected_event_date || '', budget: enq.budget || '',
        notes: enq.notes || '', status: enq.status || 'New',
      });
    } else {
      setEditingId(null);
      setForm({ ...emptyForm });
    }
    setOpenModal(true);
  };

  const handleClose = () => { setOpenModal(false); setError(''); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError('');
      const payload = { ...form, budget: form.budget ? parseFloat(form.budget) : null };
      if (editingId) {
        await api.put(`/enquiries/${editingId}`, payload);
        setSuccess('Enquiry updated successfully!');
      } else {
        await api.post('/enquiries', payload);
        setSuccess('Enquiry added successfully!');
      }
      handleClose();
      fetchEnquiries();
      setTimeout(() => setSuccess(''), 4000);
    } catch (e: any) {
      setError(e.response?.data?.message || 'Error saving enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this enquiry?')) return;
    await api.delete(`/enquiries/${id}`);
    setSuccess('Enquiry deleted.');
    fetchEnquiries();
    setTimeout(() => setSuccess(''), 3000);
  };

  const handleConvert = async (enq: any) => {
    if (!window.confirm(`Convert "${enq.name}" from Enquiry to Customer? This will create a new customer profile.`)) return;
    try {
      setConvertingId(enq.id);
      const res = await api.post(`/enquiries/${enq.id}/convert`);
      setSuccess(`✅ "${enq.name}" has been added to the Customers list! Customer ID: ${res.data.customerId}`);
      fetchEnquiries();
      setTimeout(() => setSuccess(''), 6000);
    } catch (e: any) {
      setError(e.response?.data?.message || 'Error converting enquiry.');
    } finally {
      setConvertingId(null);
    }
  };

  return (
    <Box sx={{ p: 3, maxWidth: 1400, margin: '0 auto' }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" fontWeight="bold" sx={{ color: 'primary.main', display: 'flex', alignItems: 'center', gap: 1 }}>
            <EnquiryIcon fontSize="large" /> Enquiry Management
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Track potential client enquiries. Convert confirmed ones directly to customers.
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <TextField select size="small" label="Filter Status" value={filterStatus} onChange={e => setFilterStatus(e.target.value)} sx={{ width: 160 }}>
            <MenuItem value="">All Enquiries</MenuItem>
            {['New', 'Follow Up', 'Converted', 'Lost'].map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
          </TextField>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpen()} sx={{ px: 3, borderRadius: 2, fontWeight: 'bold' }}>
            + New Enquiry
          </Button>
        </Box>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>{success}</Alert>}

      {/* Stats Row */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {['New', 'Follow Up', 'Converted', 'Lost'].map(s => (
          <Grid item xs={6} sm={3} key={s}>
            <Paper sx={{ p: 2, textAlign: 'center', borderRadius: 2 }}>
              <Typography variant="h4" fontWeight="bold" color={STATUS_COLORS[s] + '.main'}>
                {enquiries.filter(e => e.status === s).length}
              </Typography>
              <Typography variant="caption" color="text.secondary">{s}</Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>

      {/* Table */}
      <Paper sx={{ borderRadius: 3 }}>
        {loading ? (
          <Box sx={{ textAlign: 'center', py: 6 }}><CircularProgress /></Box>
        ) : enquiries.length === 0 ? (
          <Typography color="text.secondary" sx={{ py: 6, textAlign: 'center' }}>
            No enquiries yet. Click "+ New Enquiry" to add one.
          </Typography>
        ) : (
          <TableContainer>
            <Table>
              <TableHead sx={{ bgcolor: '#F8FAFC' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 'bold' }}>Name</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Phone</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Event Type</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Expected Date</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Budget</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Status</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Enquiry Date</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }} align="center">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {enquiries.map((enq: any) => (
                  <TableRow key={enq.id} hover sx={{ opacity: enq.status === 'Lost' ? 0.55 : 1 }}>
                    <TableCell>
                      <Typography fontWeight={600}>{enq.name}</Typography>
                      {enq.email && <Typography variant="caption" color="text.secondary" display="block">{enq.email}</Typography>}
                    </TableCell>
                    <TableCell>{enq.phone}</TableCell>
                    <TableCell>{enq.event_type || '—'}</TableCell>
                    <TableCell>{enq.expected_event_date || '—'}</TableCell>
                    <TableCell>{enq.budget ? `₹${Number(enq.budget).toLocaleString('en-IN')}` : '—'}</TableCell>
                    <TableCell>
                      <Chip label={enq.status} color={STATUS_COLORS[enq.status]} size="small" />
                    </TableCell>
                    <TableCell>{enq.enquiry_date}</TableCell>
                    <TableCell align="center">
                      <Tooltip title="Edit Enquiry">
                        <IconButton size="small" onClick={() => handleOpen(enq)}><EditIcon fontSize="small" /></IconButton>
                      </Tooltip>
                      {enq.status !== 'Converted' && enq.status !== 'Lost' && (
                        <Tooltip title="Convert to Customer">
                          <IconButton
                            size="small"
                            color="success"
                            disabled={convertingId === enq.id}
                            onClick={() => handleConvert(enq)}
                          >
                            <ConvertIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                      {enq.status === 'Converted' && (
                        <Tooltip title="View Customer">
                          <IconButton size="small" color="primary" onClick={() => navigate('/customers')}>
                            <ConvertIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                      <Tooltip title="Delete">
                        <IconButton size="small" color="error" onClick={() => handleDelete(enq.id)}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      {/* Add/Edit Modal */}
      <Dialog open={openModal} onClose={handleClose} maxWidth="sm" fullWidth>
        <form onSubmit={handleSubmit}>
          <DialogTitle fontWeight="bold">{editingId ? 'Edit Enquiry' : '+ New Client Enquiry'}</DialogTitle>
          <DialogContent dividers>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth required label="Client Name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth required label="Phone Number" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth label="Email (Optional)" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField select fullWidth label="Event Type" value={form.event_type} onChange={e => setForm(f => ({ ...f, event_type: e.target.value }))}>
                  {EVENT_TYPES.map(t => <MenuItem key={t} value={t}>{t}</MenuItem>)}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth required type="date" label="Enquiry Date" value={form.enquiry_date} onChange={e => setForm(f => ({ ...f, enquiry_date: e.target.value }))} InputLabelProps={{ shrink: true }} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth type="date" label="Expected Event Date" value={form.expected_event_date} onChange={e => setForm(f => ({ ...f, expected_event_date: e.target.value }))} InputLabelProps={{ shrink: true }} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth type="number" label="Budget (₹)" value={form.budget} onChange={e => setForm(f => ({ ...f, budget: e.target.value }))} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField select fullWidth label="Status" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                  {['New', 'Follow Up', 'Converted', 'Lost'].map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
                </TextField>
              </Grid>
              <Grid item xs={12}>
                <TextField fullWidth multiline rows={2} label="Notes / Remarks" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </Grid>
            </Grid>
            {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={handleClose} color="inherit">Cancel</Button>
            <Button type="submit" variant="contained" disabled={submitting}>
              {submitting ? 'Saving...' : editingId ? 'Update Enquiry' : 'Save Enquiry'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
};
