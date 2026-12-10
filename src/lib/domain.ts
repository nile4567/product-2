export type ServiceCategory =
  | 'Academic Advising'
  | 'Financial Aid'
  | 'Career Counseling'
  | 'Course Registration'
  | 'Wellness & Accessibility';

export type AppointmentStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Checked In'
  | 'Completed'
  | 'Cancelled';

export type AppointmentModality = 'In-Person' | 'Video Call';

export type NotificationChannel = 'email' | 'sms';

export type AutomationTrigger =
  | 'on_intake_created'
  | 'on_status_change'
  | 'reminder_24h'
  | 'reminder_1h'
  | 'manual_reminder';

export interface Advisor {
  id: string;
  name: string;
  role: string;
  specialty: ServiceCategory;
  location: string;
}

export interface Appointment {
  id: string;
  referenceCode: string;
  studentName: string;
  studentId: string;
  email: string;
  phone: string;
  serviceCategory: ServiceCategory;
  advisorName: string;
  appointmentDate: string; // YYYY-MM-DD
  timeSlot: string; // e.g., "10:30 AM"
  modality: AppointmentModality;
  notes: string;
  notifyEmail: boolean;
  notifySms: boolean;
  status: AppointmentStatus;
  createdAt: string;
  updatedAt: string;
  lastReminderSentAt: string | null;
  reminderCount: number;
  remindersSentTiers: string[]; // e.g., ["reminder_24h", "reminder_1h"]
}

export interface AutomationRule {
  id: string;
  name: string;
  description: string;
  trigger: AutomationTrigger;
  enabled: boolean;
  emailEnabled: boolean;
  smsEnabled: boolean;
  leadTimeHours?: number;
  targetStatuses?: AppointmentStatus[];
  subjectTemplate: string;
  bodyTemplate: string;
  smsTemplate: string;
}

export interface NotificationRecord {
  id: string;
  appointmentId: string;
  referenceCode: string;
  studentName: string;
  channel: NotificationChannel;
  recipient: string;
  trigger: AutomationTrigger;
  ruleId: string;
  ruleName: string;
  subject: string;
  message: string;
  deliveryStatus: 'Sent' | 'Webhook Dispatched' | 'Failed';
  createdAt: string;
}

export interface StoreData {
  appointments: Appointment[];
  rules: AutomationRule[];
  notifications: NotificationRecord[];
}

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  'Academic Advising',
  'Financial Aid',
  'Career Counseling',
  'Course Registration',
  'Wellness & Accessibility',
];

export const APPOINTMENT_STATUSES: AppointmentStatus[] = [
  'Pending',
  'Confirmed',
  'Checked In',
  'Completed',
  'Cancelled',
];

export const AVAILABLE_TIME_SLOTS: string[] = [
  '09:00 AM',
  '09:45 AM',
  '10:30 AM',
  '11:15 AM',
  '01:00 PM',
  '01:45 PM',
  '02:30 PM',
  '03:15 PM',
  '04:00 PM',
];

export const ADVISORS: Advisor[] = [
  {
    id: 'adv-1',
    name: 'Dr. Elena Rostova',
    role: 'Senior Academic Advisor',
    specialty: 'Academic Advising',
    location: 'North Hall · Room 204',
  },
  {
    id: 'adv-2',
    name: 'Marcus Vance',
    role: 'Financial Aid Specialist',
    specialty: 'Financial Aid',
    location: 'Student Union · Suite 112',
  },
  {
    id: 'adv-3',
    name: 'Priya Nair',
    role: 'Career & Internship Coach',
    specialty: 'Career Counseling',
    location: 'Innovation Commons · 3B',
  },
  {
    id: 'adv-4',
    name: 'Jordan Alvarez',
    role: 'Registrar & Enrollment Advisor',
    specialty: 'Course Registration',
    location: 'North Hall · Room 108',
  },
  {
    id: 'adv-5',
    name: 'Hannah Lindqvist',
    role: 'Accessibility Coordinator',
    specialty: 'Wellness & Accessibility',
    location: 'Care Center · Room 14',
  },
];

export function formatReadableDate(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const year = Number(parts[0]);
  const month = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const dt = new Date(Date.UTC(year, month, day));
  if (Number.isNaN(dt.getTime())) return dateStr;
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function getAdvisorForCategory(category: ServiceCategory): Advisor {
  return ADVISORS.find((a) => a.specialty === category) ?? ADVISORS[0];
}
