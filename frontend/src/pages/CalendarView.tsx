import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Chip,
  Button,
  IconButton,
  CircularProgress,
  Alert,
  Divider,
} from '@mui/material';
import {
  ChevronLeft as PrevIcon,
  ChevronRight as NextIcon,
  Event as EventIcon,
  CheckCircle as DoneIcon,
} from '@mui/icons-material';
import { EventBooking } from '../types';
import { api } from '../services/api';

export const CalendarView: React.FC = () => {
  const navigate = useNavigate();

  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState<EventBooking[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const fetchCalendarData = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/calendar`, {
        params: { year, month: month + 1 },
      });
      setEvents(res.data.events);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCalendarData();
  }, [year, month]);

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  // Generate Days Matrix for Month Calendar Grid
  const firstDayIndex = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const calendarCells = [];
  // Empty padding cells for start of month
  for (let i = 0; i < firstDayIndex; i++) {
    calendarCells.push(null);
  }
  // Days of month
  for (let day = 1; day <= daysInMonth; day++) {
    const formattedDay = String(day).padStart(2, '0');
    const formattedMonth = String(month + 1).padStart(2, '0');
    const dateStr = `${year}-${formattedMonth}-${formattedDay}`;
    calendarCells.push({ day, dateStr });
  }

  // Events on selected date
  const eventsOnSelectedDate = events.filter((e) => e.event_date === selectedDate);

  const formatINR = (val: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700, color: '#0F172A' }}>
            Event Schedule Calendar
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Visually check shoot availability, multi-day bookings, and upcoming dates.
          </Typography>
        </Box>
      </Box>

      <Grid container spacing={3}>
        {/* Calendar Grid */}
        <Grid item xs={12} md={8}>
          <Card sx={{ p: 2.5 }}>
            {/* Header Controls */}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                {monthNames[month]} {year}
              </Typography>

              <Box sx={{ display: 'flex', gap: 1 }}>
                <IconButton onClick={handlePrevMonth}>
                  <PrevIcon />
                </IconButton>
                <Button variant="outlined" size="small" onClick={() => setCurrentDate(new Date())}>
                  Today
                </Button>
                <IconButton onClick={handleNextMonth}>
                  <NextIcon />
                </IconButton>
              </Box>
            </Box>

            {/* Weekday Headers */}
            <Grid container spacing={1} sx={{ mb: 1, textAlign: 'center' }}>
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <Grid item xs={12 / 7} key={d}>
                  <Typography variant="subtitle2" sx={{ color: '#64748B', fontWeight: 600 }}>
                    {d}
                  </Typography>
                </Grid>
              ))}
            </Grid>

            {/* Calendar Days */}
            {loading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
                <CircularProgress />
              </Box>
            ) : (
              <Grid container spacing={1}>
                {calendarCells.map((cell, idx) => {
                  if (!cell) {
                    return (
                      <Grid item xs={12 / 7} key={idx}>
                        <Box sx={{ height: 74, bgcolor: '#F8FAFC', borderRadius: 2 }} />
                      </Grid>
                    );
                  }

                  const dayEvents = events.filter((e) => e.event_date === cell.dateStr);
                  const isBooked = dayEvents.length > 0;
                  const isSelected = selectedDate === cell.dateStr;

                  return (
                    <Grid item xs={12 / 7} key={cell.dateStr}>
                      <Box
                        onClick={() => setSelectedDate(cell.dateStr)}
                        sx={{
                          height: 74,
                          p: 1,
                          borderRadius: 2,
                          border: isSelected
                            ? '2px solid #4F46E5'
                            : isBooked
                            ? '1px solid #818CF8'
                            : '1px solid #E2E8F0',
                          bgcolor: isSelected
                            ? '#EEF2FF'
                            : isBooked
                            ? '#F5F3FF'
                            : '#FFFFFF',
                          cursor: 'pointer',
                          transition: 'all 0.2s',
                          '&:hover': {
                            transform: 'translateY(-2px)',
                            boxShadow: '0 4px 10px rgba(0,0,0,0.06)',
                          },
                        }}
                      >
                        <Typography
                          variant="body2"
                          sx={{
                            fontWeight: isSelected ? 700 : 500,
                            color: isBooked ? '#4338CA' : '#334155',
                          }}
                        >
                          {cell.day}
                        </Typography>

                        {isBooked && (
                          <Chip
                            label={`${dayEvents.length} Shoot${dayEvents.length > 1 ? 's' : ''}`}
                            size="small"
                            sx={{
                              height: 18,
                              fontSize: 10,
                              bgcolor: '#4F46E5',
                              color: '#FFF',
                              mt: 0.5,
                              maxWidth: '100%',
                            }}
                          />
                        )}
                      </Box>
                    </Grid>
                  );
                })}
              </Grid>
            )}
          </Card>
        </Grid>

        {/* Selected Date Event Side Panel */}
        <Grid item xs={12} md={4}>
          <Card sx={{ p: 2.5, height: '100%' }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>
              Bookings on {selectedDate}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {eventsOnSelectedDate.length} booking(s) scheduled for this date.
            </Typography>
            <Divider sx={{ mb: 2 }} />

            {eventsOnSelectedDate.length === 0 ? (
              <Box sx={{ py: 4, textAlign: 'center', color: '#94A3B8' }}>
                <EventIcon sx={{ fontSize: 40, mb: 1, opacity: 0.5 }} />
                <Typography variant="body2">No events booked on this date.</Typography>
                <Button
                  variant="outlined"
                  size="small"
                  sx={{ mt: 2 }}
                  onClick={() => navigate('/events?action=new')}
                >
                  + Book This Date
                </Button>
              </Box>
            ) : (
              eventsOnSelectedDate.map((ev) => (
                <Card key={ev.id} variant="outlined" sx={{ p: 2, mb: 2, bgcolor: '#F8FAFC' }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#1E1B4B' }}>
                    {ev.event_name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Customer: {ev.customer_name}
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#4F46E5', display: 'block', mt: 0.5 }}>
                    Type: {ev.event_type} • Delivery: {ev.delivery_date}
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600, mt: 1 }}>
                    Amount: {formatINR(ev.total_amount)}
                  </Typography>

                  <Button
                    size="small"
                    variant="contained"
                    fullWidth
                    sx={{ mt: 1.5 }}
                    onClick={() => navigate(`/events/${ev.id}`)}
                  >
                    View Details
                  </Button>
                </Card>
              ))
            )}
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};
