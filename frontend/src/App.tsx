import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { theme } from './theme/theme';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DashboardLayout } from './layouts/DashboardLayout';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { EventsList } from './pages/EventsList';
import { EventDetails } from './pages/EventDetails';
import { PendingPayments } from './pages/PendingPayments';
import { CalendarView } from './pages/CalendarView';
import { Customers } from './pages/Customers';
import { Packages } from './pages/Packages';
import { Reports } from './pages/Reports';
import { Expenses } from './pages/Expenses';
import { Enquiries } from './pages/Enquiries';
import { Quotation } from './pages/Quotation';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return null;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Login Route */}
            <Route path="/login" element={<Login />} />

            {/* Protected Studio App Routes */}
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="events" element={<EventsList />} />
              <Route path="events/:id" element={<EventDetails />} />
              <Route path="payments" element={<PendingPayments />} />
              <Route path="calendar" element={<CalendarView />} />
              <Route path="customers" element={<Customers />} />
              <Route path="packages" element={<Packages />} />
              <Route path="expenses" element={<Expenses />} />
              <Route path="enquiries" element={<Enquiries />} />
              <Route path="quotation" element={<Quotation />} />
              <Route path="reports" element={<Reports />} />
            </Route>

            {/* Catch All Fallback */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
