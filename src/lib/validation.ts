import {
  AppointmentModality,
  SERVICE_CATEGORIES,
  ServiceCategory,
} from './domain';

export interface IntakeFormInput {
  studentName: string;
  studentId: string;
  email: string;
  phone: string;
  serviceCategory: string;
  advisorName?: string;
  appointmentDate: string;
  timeSlot: string;
  modality: AppointmentModality | string;
  notes: string;
  notifyEmail: boolean;
  notifySms: boolean;
}

export type IntakeValidationErrors = Partial<
  Record<
    | 'studentName'
    | 'studentId'
    | 'email'
    | 'phone'
    | 'serviceCategory'
    | 'appointmentDate'
    | 'timeSlot'
    | 'notifications',
    string
  >
>;

export interface ValidationResult {
  valid: boolean;
  errors: IntakeValidationErrors;
  normalized: {
    studentName: string;
    studentId: string;
    email: string;
    phone: string;
    serviceCategory: ServiceCategory;
    advisorName: string;
    appointmentDate: string;
    timeSlot: string;
    modality: AppointmentModality;
    notes: string;
    notifyEmail: boolean;
    notifySms: boolean;
  };
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function normalizePhoneNumber(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';
  if (hasPlus) return `+${digits}`;
  if (digits.length === 10) return `+1${digits}`;
  return `+${digits}`;
}

export function isValidPhone(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

export function validateIntakeInput(
  input: IntakeFormInput,
  referenceDateIso?: string
): ValidationResult {
  const errors: IntakeValidationErrors = {};

  const studentName = (input.studentName ?? '').trim();
  const studentId = (input.studentId ?? '').trim().toUpperCase();
  const email = (input.email ?? '').trim().toLowerCase();
  const rawPhone = (input.phone ?? '').trim();
  const normalizedPhone = normalizePhoneNumber(rawPhone);
  const serviceCategory = input.serviceCategory as ServiceCategory;
  const appointmentDate = (input.appointmentDate ?? '').trim();
  const timeSlot = (input.timeSlot ?? '').trim();
  const modality: AppointmentModality =
    input.modality === 'Video Call' ? 'Video Call' : 'In-Person';
  const notes = (input.notes ?? '').trim().slice(0, 800);
  const notifyEmail = Boolean(input.notifyEmail);
  const notifySms = Boolean(input.notifySms);

  if (studentName.length < 2) {
    errors.studentName = 'Enter your full name (at least 2 characters).';
  }

  if (studentId.length < 4 || !/^[A-Z0-9-]+$/.test(studentId)) {
    errors.studentId = 'Enter a valid Student ID (e.g. NB-40921).';
  }

  if (!EMAIL_REGEX.test(email)) {
    errors.email = 'Enter a valid university or personal email address.';
  }

  if (notifySms) {
    if (!rawPhone || !isValidPhone(rawPhone)) {
      errors.phone = 'Enter a 10-digit mobile number to receive SMS reminders.';
    }
  } else if (rawPhone && !isValidPhone(rawPhone)) {
    errors.phone = 'Mobile number must contain 10 to 15 digits.';
  }

  if (!SERVICE_CATEGORIES.includes(serviceCategory)) {
    errors.serviceCategory = 'Select an advising service category.';
  }

  if (!DATE_REGEX.test(appointmentDate)) {
    errors.appointmentDate = 'Select a preferred appointment date.';
  } else if (referenceDateIso) {
    const todayPrefix = referenceDateIso.slice(0, 10);
    if (appointmentDate < todayPrefix) {
      errors.appointmentDate = 'Please choose today or a future date.';
    }
  }

  if (!timeSlot) {
    errors.timeSlot = 'Select an available appointment time slot.';
  }

  if (!notifyEmail && !notifySms) {
    errors.notifications = 'Keep at least Email or SMS enabled for appointment updates.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    normalized: {
      studentName,
      studentId,
      email,
      phone: normalizedPhone,
      serviceCategory: SERVICE_CATEGORIES.includes(serviceCategory)
        ? serviceCategory
        : 'Academic Advising',
      advisorName: (input.advisorName ?? '').trim(),
      appointmentDate,
      timeSlot,
      modality,
      notes,
      notifyEmail,
      notifySms,
    },
  };
}
