import { FormEvent, useState } from 'react';
import {
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Mail,
  MessageSquare,
  Video,
} from 'lucide-react';
import {
  ADVISORS,
  AVAILABLE_TIME_SLOTS,
  Appointment,
  AppointmentModality,
  NotificationRecord,
  SERVICE_CATEGORIES,
  ServiceCategory,
  formatReadableDate,
  getAdvisorForCategory,
} from '../lib/domain';
import { IntakeValidationErrors, validateIntakeInput } from '../lib/validation';
import { StatusIndicator } from './StatusIndicator';

const CAMPUS_IMAGE_URL =
  '/src/assets/images/campus_advising_lounge_1795121666637.jpg';

function getOffsetDate(days: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + days);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

interface StudentIntakeViewProps {
  onSubmitted: (
    appointment: Appointment,
    notifications: NotificationRecord[]
  ) => void;
  onCheckStatus: (referenceCode: string) => void;
}

export function StudentIntakeView({
  onSubmitted,
  onCheckStatus,
}: StudentIntakeViewProps) {
  const defaultDate = getOffsetDate(1);

  const [studentName, setStudentName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [serviceCategory, setServiceCategory] =
    useState<ServiceCategory>('Academic Advising');
  const [appointmentDate, setAppointmentDate] = useState(defaultDate);
  const [timeSlot, setTimeSlot] = useState('10:30 AM');
  const [modality, setModality] = useState<AppointmentModality>('In-Person');
  const [notes, setNotes] = useState('');
  const [notifyEmail, setNotifyEmail] = useState(true);
  const [notifySms, setNotifySms] = useState(true);

  const [errors, setErrors] = useState<IntakeValidationErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [imageError, setImageError] = useState(false);

  const [receipt, setReceipt] = useState<{
    appointment: Appointment;
    notifications: NotificationRecord[];
  } | null>(null);

  const matchedAdvisor = getAdvisorForCategory(serviceCategory);
  const quickDates = [
    { label: 'Today', value: getOffsetDate(0) },
    { label: 'Tomorrow', value: getOffsetDate(1) },
    { label: 'In 2 Days', value: getOffsetDate(2) },
  ];

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setServerError(null);

    const check = validateIntakeInput(
      {
        studentName,
        studentId,
        email,
        phone,
        serviceCategory,
        advisorName: matchedAdvisor.name,
        appointmentDate,
        timeSlot,
        modality,
        notes,
        notifyEmail,
        notifySms,
      },
      new Date().toISOString()
    );

    if (!check.valid) {
      setErrors(check.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(check.normalized),
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.errors) setErrors(data.errors);
        setServerError(data.error || 'Unable to submit intake request.');
        return;
      }

      setReceipt({
        appointment: data.appointment,
        notifications: data.notifications ?? [],
      });
      onSubmitted(data.appointment, data.notifications ?? []);
    } catch {
      setServerError(
        'Network error while saving your request. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleResetForm() {
    setReceipt(null);
    setStudentName('');
    setStudentId('');
    setEmail('');
    setPhone('');
    setNotes('');
    setErrors({});
    setServerError(null);
  }

  if (receipt) {
    const { appointment, notifications } = receipt;
    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4 pb-6 border-b border-slate-200">
            <div>
              <div className="flex items-center gap-2 text-emerald-700 text-sm font-medium mb-2">
                <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                <span>Intake Request Submitted</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                Reference {appointment.referenceCode}
              </h1>
              <p className="mt-1.5 text-sm text-slate-600">
                Your request is queued for staff confirmation. Automated
                notifications have been dispatched below.
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-6 border-b border-slate-200 text-sm">
            <div>
              <dt className="text-slate-500">Student</dt>
              <dd className="mt-1 font-medium text-slate-900">
                {appointment.studentName}{' '}
                <span className="font-mono text-xs text-slate-500">
                  ({appointment.studentId})
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Current Status</dt>
              <dd className="mt-1">
                <StatusIndicator status={appointment.status} />
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Service &amp; Advisor</dt>
              <dd className="mt-1 font-medium text-slate-900">
                {appointment.serviceCategory} · {appointment.advisorName}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Requested Session</dt>
              <dd className="mt-1 font-medium text-slate-900 tabular-nums">
                {formatReadableDate(appointment.appointmentDate)} ·{' '}
                {appointment.timeSlot} ({appointment.modality})
              </dd>
            </div>
          </dl>

          <div className="py-6">
            <h2 className="font-display text-base font-semibold text-slate-900 mb-3">
              Automated Notifications Dispatched ({notifications.length})
            </h2>
            {notifications.length === 0 ? (
              <p className="text-sm text-slate-600">
                No automated notifications were sent based on current channel
                preferences.
              </p>
            ) : (
              <div className="space-y-3">
                {notifications.map((ntf) => (
                  <div
                    key={ntf.id}
                    className="border border-slate-200 rounded-xl p-4 bg-slate-50"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 mb-1.5">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                        {ntf.channel === 'email' ? (
                          <Mail className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                        ) : (
                          <MessageSquare className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                        )}
                        {ntf.channel === 'email' ? 'Email' : 'SMS'} to{' '}
                        <span className="font-mono">{ntf.recipient}</span>
                      </span>
                      <span className="font-medium text-emerald-700">
                        {ntf.deliveryStatus}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-900">
                      {ntf.subject}
                    </p>
                    <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                      {ntf.message}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={() => onCheckStatus(appointment.referenceCode)}
              className="min-h-[44px] px-5 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium rounded-xl transition-colors whitespace-nowrap"
            >
              Track Appointment Status
            </button>
            <button
              type="button"
              onClick={handleResetForm}
              className="min-h-[44px] px-5 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-medium rounded-xl transition-colors whitespace-nowrap"
            >
              Submit Another Request
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <div className="mb-6 sm:mb-8 max-w-2xl">
        <p className="text-sm font-medium text-blue-700 mb-1.5">
          Student Advising &amp; Support Services
        </p>
        <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance">
          Book an Advising Session
        </h1>
        <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
          Complete your intake details below. You will receive automated email
          and SMS updates when staff confirms your slot and before your session
          starts.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left: Mobile-First Ergonomic Intake Form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 sm:p-8 flex flex-col gap-6"
        >
          {serverError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800"
            >
              {serverError}
            </div>
          )}

          {/* 1. Student Details */}
          <div className="space-y-4">
            <h2 className="font-display text-base font-semibold text-slate-900">
              01. Student Details
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="intake-name"
                  className="block text-sm font-medium text-slate-800 mb-1.5"
                >
                  Full Name
                </label>
                <input
                  id="intake-name"
                  name="studentName"
                  type="text"
                  autoComplete="name"
                  required
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="Alex Rivera"
                  aria-invalid={Boolean(errors.studentName)}
                  className={`w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                    errors.studentName ? 'border-rose-500' : 'border-slate-300'
                  }`}
                />
                {errors.studentName && (
                  <p role="alert" className="mt-1 text-xs text-rose-600">
                    {errors.studentName}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="intake-student-id"
                  className="block text-sm font-medium text-slate-800 mb-1.5"
                >
                  Student ID
                </label>
                <input
                  id="intake-student-id"
                  name="studentId"
                  type="text"
                  required
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="NB-55012"
                  aria-invalid={Boolean(errors.studentId)}
                  className={`w-full min-h-[44px] px-3.5 py-2.5 text-sm font-mono bg-white border rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                    errors.studentId ? 'border-rose-500' : 'border-slate-300'
                  }`}
                />
                {errors.studentId && (
                  <p role="alert" className="mt-1 text-xs text-rose-600">
                    {errors.studentId}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="intake-email"
                  className="block text-sm font-medium text-slate-800 mb-1.5"
                >
                  University Email
                </label>
                <input
                  id="intake-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex.rivera@northbridge.edu"
                  aria-invalid={Boolean(errors.email)}
                  className={`w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                    errors.email ? 'border-rose-500' : 'border-slate-300'
                  }`}
                />
                {errors.email && (
                  <p role="alert" className="mt-1 text-xs text-rose-600">
                    {errors.email}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="intake-phone"
                  className="block text-sm font-medium text-slate-800 mb-1.5"
                >
                  Mobile Phone (for SMS alerts)
                </label>
                <input
                  id="intake-phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(415) 555-0192"
                  aria-invalid={Boolean(errors.phone)}
                  className={`w-full min-h-[44px] px-3.5 py-2.5 text-sm font-mono bg-white border rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                    errors.phone ? 'border-rose-500' : 'border-slate-300'
                  }`}
                />
                {errors.phone && (
                  <p role="alert" className="mt-1 text-xs text-rose-600">
                    {errors.phone}
                  </p>
                )}
              </div>
            </div>
          </div>

          <hr className="border-slate-200" />

          {/* 2. Service & Schedule */}
          <div className="space-y-4">
            <h2 className="font-display text-base font-semibold text-slate-900">
              02. Service &amp; Preferred Time
            </h2>

            <div>
              <span className="block text-sm font-medium text-slate-800 mb-2">
                Service Topic
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SERVICE_CATEGORIES.map((category, index) => {
                  const active = serviceCategory === category;
                  const isLastOdd =
                    SERVICE_CATEGORIES.length % 2 === 1 &&
                    index === SERVICE_CATEGORIES.length - 1;
                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => setServiceCategory(category)}
                      aria-pressed={active}
                      className={`min-h-[44px] px-3.5 py-2.5 text-left text-sm font-medium rounded-xl border transition-colors whitespace-nowrap truncate ${
                        isLastOdd ? 'sm:col-span-2' : ''
                      } ${
                        active
                          ? 'bg-blue-50 border-blue-700 text-blue-900'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {category}
                    </button>
                  );
                })}
              </div>
              {errors.serviceCategory && (
                <p role="alert" className="mt-1 text-xs text-rose-600">
                  {errors.serviceCategory}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="intake-date"
                  className="block text-sm font-medium text-slate-800 mb-1.5"
                >
                  Preferred Date
                </label>
                <input
                  id="intake-date"
                  name="appointmentDate"
                  type="date"
                  min={getOffsetDate(0)}
                  value={appointmentDate}
                  onChange={(e) => setAppointmentDate(e.target.value)}
                  className={`w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border rounded-xl text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                    errors.appointmentDate
                      ? 'border-rose-500'
                      : 'border-slate-300'
                  }`}
                />
                <div className="mt-2 flex items-center gap-1.5">
                  {quickDates.map((qd) => (
                    <button
                      key={qd.label}
                      type="button"
                      onClick={() => setAppointmentDate(qd.value)}
                      className={`min-h-[36px] px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                        appointmentDate === qd.value
                          ? 'bg-slate-900 border-slate-900 text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {qd.label}
                    </button>
                  ))}
                </div>
                {errors.appointmentDate && (
                  <p role="alert" className="mt-1 text-xs text-rose-600">
                    {errors.appointmentDate}
                  </p>
                )}
              </div>

              <div>
                <span className="block text-sm font-medium text-slate-800 mb-1.5">
                  Session Format
                </span>
                <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setModality('In-Person')}
                    aria-pressed={modality === 'In-Person'}
                    className={`min-h-[40px] px-3 py-2 text-sm font-medium rounded-lg flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                      modality === 'In-Person'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Building2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>In-Person</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setModality('Video Call')}
                    aria-pressed={modality === 'Video Call'}
                    className={`min-h-[40px] px-3 py-2 text-sm font-medium rounded-lg flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                      modality === 'Video Call'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Video className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Video Call</span>
                  </button>
                </div>
              </div>
            </div>

            <div>
              <span className="block text-sm font-medium text-slate-800 mb-2">
                Available Time Slots
              </span>
              <div className="grid grid-cols-3 gap-2">
                {AVAILABLE_TIME_SLOTS.map((slot) => {
                  const selected = timeSlot === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setTimeSlot(slot)}
                      aria-pressed={selected}
                      className={`min-h-[44px] px-2.5 py-2 text-xs sm:text-sm font-medium tabular-nums rounded-xl border transition-colors whitespace-nowrap ${
                        selected
                          ? 'bg-blue-700 border-blue-700 text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
              {errors.timeSlot && (
                <p role="alert" className="mt-1 text-xs text-rose-600">
                  {errors.timeSlot}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="intake-notes"
                className="block text-sm font-medium text-slate-800 mb-1.5"
              >
                What would you like to discuss? (optional)
              </label>
              <textarea
                id="intake-notes"
                name="notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Share course codes, deadlines, or questions so your advisor can prepare..."
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <hr className="border-slate-200" />

          {/* 3. Automated Email/SMS Opt-In */}
          <div className="space-y-3">
            <h2 className="font-display text-base font-semibold text-slate-900">
              03. Automated Reminders &amp; Status Alerts
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex items-start gap-3 p-3.5 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50 min-h-[44px]">
                <input
                  type="checkbox"
                  checked={notifyEmail}
                  onChange={(e) => setNotifyEmail(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />
                <span className="text-sm">
                  <span className="block font-medium text-slate-900">
                    Email Notifications
                  </span>
                  <span className="block text-xs text-slate-500">
                    Intake receipt, status updates, and 24h reminder
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-3 p-3.5 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50 min-h-[44px]">
                <input
                  type="checkbox"
                  checked={notifySms}
                  onChange={(e) => setNotifySms(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />
                <span className="text-sm">
                  <span className="block font-medium text-slate-900">
                    SMS Text Reminders
                  </span>
                  <span className="block text-xs text-slate-500">
                    Instant status alerts and 1h check-in prompt
                  </span>
                </span>
              </label>
            </div>
            {errors.notifications && (
              <p role="alert" className="text-xs text-rose-600">
                {errors.notifications}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[48px] px-6 py-3 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-medium text-sm sm:text-base rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-700"
          >
            {submitting ? 'Submitting Request...' : 'Submit Intake Request'}
          </button>
        </form>

        {/* Right: Matched Advisor Context & Automated Flow Preview */}
        <aside className="lg:col-span-5 flex flex-col gap-6">
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex-1 flex flex-col">
            <div className="relative h-56 sm:h-64 bg-slate-200 shrink-0">
              {!imageError ? (
                <img
                  src={CAMPUS_IMAGE_URL}
                  alt="Northbridge University sunlit student advising center lounge"
                  referrerPolicy="no-referrer"
                  onError={() => setImageError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-slate-100 to-slate-200 flex flex-col items-center justify-center p-6 text-slate-600">
                  <Building2 className="w-8 h-8 mb-2" aria-hidden="true" />
                  <span className="text-sm font-medium">
                    Northbridge Advising Center
                  </span>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
              <div className="absolute bottom-4 left-5 right-5 text-white">
                <p className="text-xs font-medium text-slate-200">
                  Assigned Advisor
                </p>
                <p className="font-display text-lg font-bold">
                  {matchedAdvisor.name}
                </p>
                <p className="text-xs text-slate-200">
                  {matchedAdvisor.role} · {matchedAdvisor.location}
                </p>
              </div>
            </div>

            <div className="p-6 flex-1 flex flex-col justify-between gap-6">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 mb-3">
                  Automated Communication Timeline
                </h2>
                <ol className="space-y-4 text-sm">
                  <li className="flex items-start gap-3">
                    <span className="font-mono text-xs font-medium text-blue-700 pt-0.5 tabular-nums">
                      01
                    </span>
                    <div>
                      <p className="font-medium text-slate-900">
                        Instant Intake Receipt
                      </p>
                      <p className="text-slate-600 text-xs mt-0.5 leading-relaxed">
                        Email and SMS confirmation sent immediately with your
                        reference code.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="font-mono text-xs font-medium text-blue-700 pt-0.5 tabular-nums">
                      02
                    </span>
                    <div>
                      <p className="font-medium text-slate-900">
                        Staff Confirmation &amp; Status Updates
                      </p>
                      <p className="text-slate-600 text-xs mt-0.5 leading-relaxed">
                        Whenever an advisor confirms, checks you in, or updates
                        your slot, an alert is dispatched automatically.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="font-mono text-xs font-medium text-blue-700 pt-0.5 tabular-nums">
                      03
                    </span>
                    <div>
                      <p className="font-medium text-slate-900">
                        24-Hour &amp; 1-Hour Reminders
                      </p>
                      <p className="text-slate-600 text-xs mt-0.5 leading-relaxed">
                        Scheduled reminders keep your room or video link front
                        and center before your meeting.
                      </p>
                    </div>
                  </li>
                </ol>
              </div>

              <div className="pt-4 border-t border-slate-200">
                <p className="text-xs font-medium text-slate-500 mb-2">
                  Advising Team Coverage
                </p>
                <ul className="space-y-1.5 text-xs text-slate-700">
                  {ADVISORS.map((adv) => (
                    <li
                      key={adv.id}
                      className="flex items-center justify-between gap-2"
                    >
                      <span className="font-medium text-slate-900">
                        {adv.name}
                      </span>
                      <span className="text-slate-500 truncate">
                        {adv.specialty}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex items-center gap-4 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                    Mon–Fri
                  </span>
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    09:00 AM – 04:30 PM
                  </span>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
