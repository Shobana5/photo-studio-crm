import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  TextField,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  CircularProgress,
  IconButton,
  Switch,
  FormControlLabel,
  FormGroup,
  Checkbox,
} from '@mui/material';
import { Add as AddIcon, Edit as EditIcon, CheckCircle as CheckIcon } from '@mui/icons-material';
import { Package } from '../types';
import { api } from '../services/api';

const AVAILABLE_SERVICES = [
  'Photography',
  'Videography',
  'Cinematic Teaser',
  'Drone Shoot',
  'Pre-Wedding Shoot',
  'Photo Editing & Retouching',
  'Video Editing',
  'Printed Photo Album',
  'Raw Media Files Included',
];

export const Packages: React.FC = () => {
  const [searchParams] = useSearchParams();

  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal States
  const [openModal, setOpenModal] = useState(false);
  const [editingPackage, setEditingPackage] = useState<Package | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState<number | ''>('');
  const [durationHours, setDurationHours] = useState<number>(4);
  const [selectedServices, setSelectedServices] = useState<string[]>(['Photography', 'Photo Editing & Retouching']);
  const [notes, setNotes] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [modalError, setModalError] = useState('');

  const fetchPackages = async () => {
    try {
      setLoading(true);
      const res = await api.get('/packages');
      setPackages(res.data.packages);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch packages.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPackages();

    if (searchParams.get('action') === 'new') {
      openAddModal();
    }
  }, []);

  const openAddModal = () => {
    setEditingPackage(null);
    setName('');
    setDescription('');
    setPrice('');
    setDurationHours(4);
    setSelectedServices(['Photography', 'Photo Editing & Retouching']);
    setNotes('');
    setIsActive(true);
    setModalError('');
    setOpenModal(true);
  };

  const openEditModal = (pkg: Package) => {
    setEditingPackage(pkg);
    setName(pkg.name);
    setDescription(pkg.description || '');
    setPrice(pkg.price);
    setDurationHours(pkg.duration_hours || 4);
    setSelectedServices(pkg.included_services || []);
    setNotes(pkg.notes || '');
    setIsActive(pkg.is_active);
    setModalError('');
    setOpenModal(true);
  };

  const toggleService = (service: string) => {
    if (selectedServices.includes(service)) {
      setSelectedServices(selectedServices.filter((s) => s !== service));
    } else {
      setSelectedServices([...selectedServices, service]);
    }
  };

  const handleSubmit = async () => {
    setModalError('');
    if (!name.trim()) return setModalError('Package name is required.');
    if (price === '' || price < 0) return setModalError('Price must be greater than or equal to 0.');

    try {
      if (editingPackage) {
        await api.put(`/packages/${editingPackage.id}`, {
          name,
          description,
          price: Number(price),
          duration_hours: durationHours,
          included_services: selectedServices,
          notes,
          is_active: isActive,
        });
      } else {
        await api.post('/packages', {
          name,
          description,
          price: Number(price),
          duration_hours: durationHours,
          included_services: selectedServices,
          notes,
          is_active: isActive,
        });
      }

      setOpenModal(false);
      fetchPackages();
    } catch (err: any) {
      setModalError(err.response?.data?.message || 'Failed to save package.');
    }
  };

  const togglePackageActive = async (pkg: Package) => {
    try {
      await api.patch(`/packages/${pkg.id}/status`, { is_active: !pkg.is_active });
      fetchPackages();
    } catch (err: any) {
      alert('Failed to update active status.');
    }
  };

  const formatINR = (val: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700, color: '#0F172A' }}>
            Photography Packages
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Configure photo studio service packages, duration, pricing, and active status.
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openAddModal}>
          Create Package
        </Button>
      </Box>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      ) : (
        <Grid container spacing={3}>
          {packages.map((pkg) => (
            <Grid item xs={12} sm={6} md={4} key={pkg.id}>
              <Card
                sx={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  border: pkg.is_active ? '1px solid #E2E8F0' : '1px dashed #CBD5E1',
                  opacity: pkg.is_active ? 1 : 0.7,
                }}
              >
                <CardContent sx={{ flexGrow: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                    <Typography variant="h6" sx={{ fontWeight: 700, color: '#0F172A' }}>
                      {pkg.name}
                    </Typography>
                    <Chip
                      label={pkg.is_active ? 'Active' : 'Inactive'}
                      size="small"
                      color={pkg.is_active ? 'success' : 'default'}
                    />
                  </Box>

                  <Typography variant="h4" sx={{ color: '#4F46E5', fontWeight: 700, my: 1.5 }}>
                    {formatINR(pkg.price)}
                  </Typography>

                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    {pkg.description || 'No description available.'}
                  </Typography>

                  <Typography variant="caption" sx={{ fontWeight: 600, color: '#64748B', display: 'block', mb: 1 }}>
                    Coverage Duration: {pkg.duration_hours} Hours
                  </Typography>

                  <Typography variant="caption" sx={{ fontWeight: 600, color: '#334155', display: 'block', mb: 1 }}>
                    Included Services:
                  </Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.8, mb: 2 }}>
                    {(pkg.included_services || []).map((srv) => (
                      <Chip key={srv} label={srv} size="small" variant="outlined" sx={{ fontSize: 11 }} />
                    ))}
                  </Box>
                </CardContent>

                <Box sx={{ p: 2, pt: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <FormControlLabel
                    control={
                      <Switch
                        size="small"
                        checked={pkg.is_active}
                        onChange={() => togglePackageActive(pkg)}
                      />
                    }
                    label={<Typography variant="caption">Active</Typography>}
                  />

                  <Button size="small" variant="outlined" startIcon={<EditIcon />} onClick={() => openEditModal(pkg)}>
                    Edit
                  </Button>
                </Box>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* ADD / EDIT PACKAGE MODAL */}
      <Dialog open={openModal} onClose={() => setOpenModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>
          {editingPackage ? 'Edit Package' : 'Create Photography Package'}
        </DialogTitle>
        <DialogContent dividers>
          {modalError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {modalError}
            </Alert>
          )}

          <Grid container spacing={2}>
            <Grid item xs={12} sm={8}>
              <TextField
                fullWidth
                required
                label="Package Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </Grid>

            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                required
                type="number"
                label="Price (₹)"
                value={price}
                onChange={(e) => setPrice(e.target.value !== '' ? Number(e.target.value) : '')}
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={2}
                label="Description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                type="number"
                label="Duration (Hours)"
                value={durationHours}
                onChange={(e) => setDurationHours(Number(e.target.value))}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <FormControlLabel
                control={<Switch checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />}
                label="Available / Active"
              />
            </Grid>

            <Grid item xs={12}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                Select Included Services:
              </Typography>
              <FormGroup row sx={{ gap: 1 }}>
                {AVAILABLE_SERVICES.map((srv) => (
                  <FormControlLabel
                    key={srv}
                    control={
                      <Checkbox
                        size="small"
                        checked={selectedServices.includes(srv)}
                        onChange={() => toggleService(srv)}
                      />
                    }
                    label={<Typography variant="body2">{srv}</Typography>}
                  />
                ))}
              </FormGroup>
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={2}
                label="Internal Notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setOpenModal(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSubmit}>
            Save Package
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
