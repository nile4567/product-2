import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateAutomationTriggers,
  findAppointmentsNeedingReminders,
  computeAdminMetrics,
} from './automation';
import { createInitialRules } from './seed';
import { Appointment } from './domain';

const sampleAppt: Appointment = {
  id: 'appt-test-1',
  referenceCode: 'NB-9001',
  studentName: 'Alex Rivera',
  studentId: 'NB-55012',
  email: 'alex.rivera@northbridge.edu',
  phone: '+14155550111',
  serviceCategory: 'Academic Advising',
  advisorName: 'Dr. Elena Rostova',
  appointmentDate: '2026-11-20',
  timeSlot: '10:30 AM',
  modality: 'In-Person',
  notes: 'Degree plan review',
  notifyEmail: true,
  notifySms: true,
  status: 'Pending',
  createdAt: '2026-11-19T12:00:00Z',
  updatedAt: '2026-11-19T12:00:00Z',
  lastReminderSentAt: null,
  reminderCount: 0,
  remindersSentTiers: [],
};

test('fires both email and SMS on intake creation when both are enabled', () => {
  const rules = createInitialRules();
  const generated = evaluateAutomationTriggers({
    trigger: 'on_intake_created',
    appointment: sampleAppt,
    rules,
    nowIso: '2026-11-19T12:05:00Z',
  });

  assert.equal(generated.length, 2);
  assert.equal(generated[0].channel, 'email');
  assert.match(generated[0].subject, /NB-9001/);
  assert.equal(generated[1].channel, 'sms');
  assert.match(generated[1].message, /NB-9001/);
});

test('respects student SMS opt-out when status changes to Confirmed', () => {
  const rules = createInitialRules();
  const confirmedNoSms: Appointment = {
    ...sampleAppt,
    notifySms: false,
    status: 'Confirmed',
  };

  const generated = evaluateAutomationTriggers({
    trigger: 'on_status_change',
    appointment: confirmedNoSms,
    previousStatus: 'Pending',
    rules,
    nowIso: '2026-11-19T13:00:00Z',
  });

  assert.equal(generated.length, 1);
  assert.equal(generated[0].channel, 'email');
  assert.match(generated[0].message, /Pending to Confirmed/);
});

test('scheduler triggers 24h reminder once for confirmed appointments in window', () => {
  const rules = createInitialRules();
  const confirmedAppt: Appointment = {
    ...sampleAppt,
    status: 'Confirmed',
    appointmentDate: '2026-11-20',
    timeSlot: '10:30 AM',
  };

  const sweep1 = findAppointmentsNeedingReminders(
    [confirmedAppt],
    rules,
    '2026-11-19T18:00:00'
  );
  assert.equal(sweep1.dueNotifications.length, 2);
  assert.equal(sweep1.updatedAppointments.length, 1);
  assert.deepEqual(sweep1.updatedAppointments[0].remindersSentTiers, [
    'reminder_24h',
  ]);

  // Running again at same window must not duplicate reminder_24h
  const sweep2 = findAppointmentsNeedingReminders(
    sweep1.updatedAppointments,
    rules,
    '2026-11-19T18:10:00'
  );
  assert.equal(sweep2.dueNotifications.length, 0);
});

test('computes admin metrics accurately', () => {
  const rules = createInitialRules();
  const ntfs = evaluateAutomationTriggers({
    trigger: 'on_intake_created',
    appointment: sampleAppt,
    rules,
    nowIso: '2026-11-19T12:00:00Z',
  });

  const metrics = computeAdminMetrics(
    [sampleAppt, { ...sampleAppt, id: 'appt-2', status: 'Confirmed' }],
    ntfs
  );

  assert.equal(metrics.totalAppointments, 2);
  assert.equal(metrics.pendingCount, 1);
  assert.equal(metrics.confirmedCount, 1);
  assert.equal(metrics.emailSentCount, 1);
  assert.equal(metrics.smsSentCount, 1);
});
