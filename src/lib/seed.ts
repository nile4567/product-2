import { Appointment, AutomationRule, NotificationRecord, StoreData } from './domain';

function offsetDateIso(daysOffset: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + daysOffset);
  const year = dt.getFullYear();
  const month = String(dt.getMonth() + 1).padStart(2, '0');
  const day = String(dt.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createInitialRules(): AutomationRule[] {
  return [
    {
      id: 'rule-intake-confirm',
      name: 'Intake Confirmation',
      description: 'Triggers immediately when a student submits an advising intake form.',
      trigger: 'on_intake_created',
      enabled: true,
      emailEnabled: true,
      smsEnabled: true,
      subjectTemplate: 'Advising Request Received ({{referenceCode}})',
      bodyTemplate:
        'Hi {{studentName}}, we received your {{serviceCategory}} request with {{advisorName}} for {{appointmentDate}} at {{timeSlot}} ({{modality}}). Reference code: {{referenceCode}}. Current status: {{status}}.',
      smsTemplate:
        'Northbridge Advising: Request {{referenceCode}} received for {{appointmentDate}} at {{timeSlot}} ({{serviceCategory}}). Status: {{status}}.',
    },
    {
      id: 'rule-status-update',
      name: 'Status Update Alert',
      description: 'Notifies students automatically whenever staff updates appointment status.',
      trigger: 'on_status_change',
      enabled: true,
      emailEnabled: true,
      smsEnabled: true,
      targetStatuses: ['Confirmed', 'Checked In', 'Completed', 'Cancelled'],
      subjectTemplate: 'Appointment {{status}}: {{serviceCategory}} ({{referenceCode}})',
      bodyTemplate:
        'Hi {{studentName}}, your advising appointment ({{referenceCode}}) with {{advisorName}} on {{appointmentDate}} at {{timeSlot}} has been updated from {{previousStatus}} to {{status}}.',
      smsTemplate:
        'Northbridge Advising: Appt {{referenceCode}} ({{appointmentDate}} {{timeSlot}}) is now {{status}}. Questions? Reply or check portal.',
    },
    {
      id: 'rule-reminder-24h',
      name: '24-Hour Appointment Reminder',
      description: 'Automated reminder sent within 24 hours of a confirmed session.',
      trigger: 'reminder_24h',
      enabled: true,
      emailEnabled: true,
      smsEnabled: true,
      leadTimeHours: 24,
      subjectTemplate: 'Reminder: {{appointmentDate}} at {{timeSlot}} · {{serviceCategory}}',
      bodyTemplate:
        'Hi {{studentName}}, this is an upcoming reminder for your {{modality}} {{serviceCategory}} appointment with {{advisorName}} on {{appointmentDate}} at {{timeSlot}}. Reference: {{referenceCode}}.',
      smsTemplate:
        'Reminder: {{serviceCategory}} appt ({{referenceCode}}) on {{appointmentDate}} at {{timeSlot}} with {{advisorName}}.',
    },
    {
      id: 'rule-reminder-1h',
      name: '1-Hour Check-In Reminder',
      description: 'Final prompt sent 1 hour before confirmed sessions begin.',
      trigger: 'reminder_1h',
      enabled: true,
      emailEnabled: false,
      smsEnabled: true,
      leadTimeHours: 1,
      subjectTemplate: 'Starting Soon: {{serviceCategory}} at {{timeSlot}}',
      bodyTemplate:
        'Hi {{studentName}}, your {{serviceCategory}} session with {{advisorName}} begins in about 1 hour ({{timeSlot}}, {{modality}}).',
      smsTemplate:
        'Starting in 1 hr: {{serviceCategory}} ({{referenceCode}}) at {{timeSlot}} · {{modality}} with {{advisorName}}.',
    },
    {
      id: 'rule-manual-reminder',
      name: 'Staff Manual Reminder',
      description: 'Dispatched when an advisor triggers an immediate reminder from the queue.',
      trigger: 'manual_reminder',
      enabled: true,
      emailEnabled: true,
      smsEnabled: true,
      subjectTemplate: 'Appointment Reminder: {{appointmentDate}} at {{timeSlot}}',
      bodyTemplate:
        'Hi {{studentName}}, your advisor {{advisorName}} sent a reminder for your {{serviceCategory}} appointment on {{appointmentDate}} at {{timeSlot}} ({{modality}}). Reference: {{referenceCode}}.',
      smsTemplate:
        'Northbridge Reminder: {{serviceCategory}} with {{advisorName}} on {{appointmentDate}} at {{timeSlot}} ({{referenceCode}}).',
    },
  ];
}

export function createSeedStore(): StoreData {
  const now = new Date();
  const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString();
  const fiveHoursAgo = new Date(now.getTime() - 5 * 60 * 60 * 1000).toISOString();
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();

  const today = offsetDateIso(0);
  const tomorrow = offsetDateIso(1);
  const inTwoDays = offsetDateIso(2);

  const appointments: Appointment[] = [
    {
      id: 'appt-1041',
      referenceCode: 'NB-1041',
      studentName: 'Maya Chen',
      studentId: 'NB-88310',
      email: 'm.chen@northbridge.edu',
      phone: '+14155550142',
      serviceCategory: 'Academic Advising',
      advisorName: 'Dr. Elena Rostova',
      appointmentDate: tomorrow,
      timeSlot: '10:30 AM',
      modality: 'In-Person',
      notes: 'Reviewing Spring semester upper-division CS electives and degree audit.',
      notifyEmail: true,
      notifySms: true,
      status: 'Confirmed',
      createdAt: yesterday,
      updatedAt: fiveHoursAgo,
      lastReminderSentAt: fiveHoursAgo,
      reminderCount: 1,
      remindersSentTiers: ['reminder_24h'],
    },
    {
      id: 'appt-1042',
      referenceCode: 'NB-1042',
      studentName: 'Devon Brooks',
      studentId: 'NB-72904',
      email: 'd.brooks@northbridge.edu',
      phone: '+14155550198',
      serviceCategory: 'Financial Aid',
      advisorName: 'Marcus Vance',
      appointmentDate: tomorrow,
      timeSlot: '01:45 PM',
      modality: 'Video Call',
      notes: 'Questions regarding Pell grant disbursement schedule and work-study eligibility.',
      notifyEmail: true,
      notifySms: true,
      status: 'Pending',
      createdAt: twoHoursAgo,
      updatedAt: twoHoursAgo,
      lastReminderSentAt: null,
      reminderCount: 0,
      remindersSentTiers: [],
    },
    {
      id: 'appt-1043',
      referenceCode: 'NB-1043',
      studentName: 'Sofia Patel',
      studentId: 'NB-91045',
      email: 's.patel@northbridge.edu',
      phone: '+14155550163',
      serviceCategory: 'Career Counseling',
      advisorName: 'Priya Nair',
      appointmentDate: today,
      timeSlot: '03:15 PM',
      modality: 'In-Person',
      notes: 'Portfolio and resume review ahead of summer engineering internship fair.',
      notifyEmail: true,
      notifySms: true,
      status: 'Checked In',
      createdAt: yesterday,
      updatedAt: twoHoursAgo,
      lastReminderSentAt: fiveHoursAgo,
      reminderCount: 1,
      remindersSentTiers: ['reminder_24h'],
    },
    {
      id: 'appt-1044',
      referenceCode: 'NB-1044',
      studentName: 'Liam O’Connor',
      studentId: 'NB-64219',
      email: 'l.oconnor@northbridge.edu',
      phone: '+14155550174',
      serviceCategory: 'Course Registration',
      advisorName: 'Jordan Alvarez',
      appointmentDate: inTwoDays,
      timeSlot: '09:45 AM',
      modality: 'Video Call',
      notes: 'Need prerequisite override form for BIO-310 lab section.',
      notifyEmail: true,
      notifySms: false,
      status: 'Pending',
      createdAt: fiveHoursAgo,
      updatedAt: fiveHoursAgo,
      lastReminderSentAt: null,
      reminderCount: 0,
      remindersSentTiers: [],
    },
    {
      id: 'appt-1045',
      referenceCode: 'NB-1045',
      studentName: 'Nadia Al-Mansoor',
      studentId: 'NB-55182',
      email: 'n.almansoor@northbridge.edu',
      phone: '+14155550129',
      serviceCategory: 'Wellness & Accessibility',
      advisorName: 'Hannah Lindqvist',
      appointmentDate: today,
      timeSlot: '11:15 AM',
      modality: 'In-Person',
      notes: 'Exam accommodation renewal for upcoming midterms.',
      notifyEmail: true,
      notifySms: true,
      status: 'Completed',
      createdAt: yesterday,
      updatedAt: twoHoursAgo,
      lastReminderSentAt: yesterday,
      reminderCount: 1,
      remindersSentTiers: ['reminder_24h'],
    },
  ];

  const notifications: NotificationRecord[] = [
    {
      id: 'ntf-seed-1',
      appointmentId: 'appt-1042',
      referenceCode: 'NB-1042',
      studentName: 'Devon Brooks',
      channel: 'email',
      recipient: 'd.brooks@northbridge.edu',
      trigger: 'on_intake_created',
      ruleId: 'rule-intake-confirm',
      ruleName: 'Intake Confirmation',
      subject: 'Advising Request Received (NB-1042)',
      message:
        'Hi Devon Brooks, we received your Financial Aid request with Marcus Vance for tomorrow at 01:45 PM (Video Call). Reference code: NB-1042. Current status: Pending.',
      deliveryStatus: 'Sent',
      createdAt: twoHoursAgo,
    },
    {
      id: 'ntf-seed-2',
      appointmentId: 'appt-1042',
      referenceCode: 'NB-1042',
      studentName: 'Devon Brooks',
      channel: 'sms',
      recipient: '+14155550198',
      trigger: 'on_intake_created',
      ruleId: 'rule-intake-confirm',
      ruleName: 'Intake Confirmation',
      subject: 'SMS · Intake Confirmation',
      message:
        'Northbridge Advising: Request NB-1042 received for tomorrow at 01:45 PM (Financial Aid). Status: Pending.',
      deliveryStatus: 'Sent',
      createdAt: twoHoursAgo,
    },
    {
      id: 'ntf-seed-3',
      appointmentId: 'appt-1041',
      referenceCode: 'NB-1041',
      studentName: 'Maya Chen',
      channel: 'email',
      recipient: 'm.chen@northbridge.edu',
      trigger: 'on_status_change',
      ruleId: 'rule-status-update',
      ruleName: 'Status Update Alert',
      subject: 'Appointment Confirmed: Academic Advising (NB-1041)',
      message:
        'Hi Maya Chen, your advising appointment (NB-1041) with Dr. Elena Rostova at 10:30 AM has been updated from Pending to Confirmed.',
      deliveryStatus: 'Sent',
      createdAt: fiveHoursAgo,
    },
    {
      id: 'ntf-seed-4',
      appointmentId: 'appt-1041',
      referenceCode: 'NB-1041',
      studentName: 'Maya Chen',
      channel: 'sms',
      recipient: '+14155550142',
      trigger: 'reminder_24h',
      ruleId: 'rule-reminder-24h',
      ruleName: '24-Hour Appointment Reminder',
      subject: 'SMS · 24-Hour Appointment Reminder',
      message:
        'Reminder: Academic Advising appt (NB-1041) tomorrow at 10:30 AM with Dr. Elena Rostova.',
      deliveryStatus: 'Sent',
      createdAt: fiveHoursAgo,
    },
  ];

  return {
    appointments,
    rules: createInitialRules(),
    notifications,
  };
}
