export interface Admin {
  id: number;
  email: string;
}

export interface Customer {
  id: number;
  name: string;
  phone: string;
  email?: string | null;
  address?: string | null;
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface Package {
  id: number;
  name: string;
  description?: string | null;
  price: number;
  duration_hours: number;
  included_services: string[];
  notes?: string | null;
  is_active: boolean;
  created_at?: string;
}

export type EventStatus =
  | 'Inquiry'
  | 'Confirmed'
  | 'Upcoming'
  | 'Shoot Completed'
  | 'Editing'
  | 'Ready for Delivery'
  | 'Delivered'
  | 'Cancelled';

export type PaymentStatus = 'Pending' | 'Partially Paid' | 'Fully Paid' | 'Overdue';

export interface EventBooking {
  id: number;
  customer_id: number;
  package_id?: number | null;
  event_name: string;
  event_type: string;
  event_date: string;
  start_time?: string | null;
  end_time?: string | null;
  location?: string | null;
  number_of_days: number;
  total_amount: number;
  amount_paid: number;
  balance: number;
  delivery_date: string;
  status: EventStatus;
  payment_status: PaymentStatus;
  notes?: string | null;
  created_at?: string;

  // Joined fields
  customer_name?: string;
  customer_phone?: string;
  customer_email?: string;
  customer_address?: string;
  customer_notes?: string;
  package_name?: string;
}

export interface PaymentTransaction {
  id: number;
  event_id: number;
  amount: number;
  payment_date: string;
  payment_method: 'Cash' | 'Bank Transfer' | 'UPI' | 'Credit Card' | 'Cheque' | 'Other';
  notes?: string | null;
  created_at?: string;
  event_name?: string;
}

export interface DeliveryDateHistory {
  id: number;
  event_id: number;
  old_delivery_date: string;
  new_delivery_date: string;
  reason: string;
  changed_at: string;
}

export interface DeliveryAlert {
  type: 'OVERDUE' | 'DUE_TODAY' | 'REMINDER_10_DAYS';
  severity: 'error' | 'warning' | 'info';
  message: string;
  eventId: number;
  deliveryDate: string;
  daysRemaining?: number;
  daysOverdue?: number;
}

export interface DashboardData {
  summaryCards: {
    totalEvents: number;
    upcomingEvents: number;
    completedEvents: number;
    pendingPaymentsCount: number;
    totalRevenue: number;
    currentMonthRevenue: number;
    currentMonthExpenses?: number;
    netMonthlyProfit?: number;
    outstandingBalance: number;
    eventsThisMonth: number;
    eventsNextMonth: number;
  };
  alerts: {
    deliveryAlerts: DeliveryAlert[];
    pendingPaymentsCount: number;
    totalOutstandingBalance: number;
    upcomingNext7Days: any[];
  };
  charts: {
    monthlyEvents: { month: string; events: number }[];
    monthlyTurnover: { month: string; revenue: number }[];
  };
}
