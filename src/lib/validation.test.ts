import test from 'node:test';
import assert from 'node:assert/strict';
import { validateIntakeInput, normalizePhoneNumber } from './validation';

test('normalizes 10-digit US phone numbers to E.164 format', () => {
  assert.equal(normalizePhoneNumber('(415) 555-0192'), '+14155550192');
  assert.equal(normalizePhoneNumber('+44 20 7946 0958'), '+442079460958');
});

test('rejects missing required intake fields and invalid email/phone', () => {
  const result = validateIntakeInput(
    {
      studentName: 'A',
      studentId: '12',
      email: 'not-an-email',
      phone: '123',
      serviceCategory: 'Academic Advising',
      appointmentDate: '2026-11-20',
      timeSlot: '',
      modality: 'In-Person',
      notes: '',
      notifyEmail: true,
      notifySms: true,
    },
    '2026-11-19T12:00:00Z'
  );

  assert.equal(result.valid, false);
  assert.ok(result.errors.studentName);
  assert.ok(result.errors.studentId);
  assert.ok(result.errors.email);
  assert.ok(result.errors.phone);
  assert.ok(result.errors.timeSlot);
});

test('accepts valid student intake with email only when SMS opt-in is disabled', () => {
  const result = validateIntakeInput(
    {
      studentName: 'Alex Rivera',
      studentId: 'NB-55012',
      email: 'Alex.Rivera@Northbridge.edu',
      phone: '',
      serviceCategory: 'Financial Aid',
      appointmentDate: '2026-11-20',
      timeSlot: '10:30 AM',
      modality: 'Video Call',
      notes: 'Need FAFSA verification check.',
      notifyEmail: true,
      notifySms: false,
    },
    '2026-11-19T12:00:00Z'
  );

  assert.equal(result.valid, true);
  assert.equal(result.normalized.email, 'alex.rivera@northbridge.edu');
  assert.equal(result.normalized.studentId, 'NB-55012');
});
