import { FormEvent, useEffect, useState } from 'react';
import { Mail, MessageSquare, Search } from 'lucide-react';
import {
  Appointment,
  NotificationRecord,
  formatReadableDate,
} from '../lib/domain';
import { StatusIndicator } from './StatusIndicator';

interface StatusLookupViewProps {
  initialQuery?: string;
}

export function StatusLookupView({ initialQuery = '' }: StatusLookupViewProps) {
  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);

  async function runLookup(term: string) {
    const clean = term.trim();
    if (!clean) {
      setError('Enter a reference code (e.g. NB-1041) or university email.');
      return;
    }
    setError(null);
    setLoading(true);
    setSearched(true);
    try {
      const res = await fetch(
        `/api/appointments?lookup=${encodeURIComponent(clean)}`
      );
      if (!res.ok) throw new Error('Lookup failed');
      const data = await res.json();
      setAppointments(data.appointments ?? []);
      setNotifications(data.notifications ?? []);
    } catch {
      setError('Unable to check status right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      void runLookup(initialQuery);
    }
  }, [initialQuery]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void runLookup(query);
  }

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <div className="mb-6">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
          Check Appointment Status
        </h1>
        <p className="mt-1.5 text-sm sm:text-base text-slate-600">
          Look up your current advising status and view automated email and SMS
          notifications sent to you.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 mb-6"
      >
        <label
          htmlFor="lookup-input"
          className="block text-sm font-medium text-slate-800 mb-2"
        >
          Reference Code, Student ID, or University Email
        </label>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="lookup-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="NB-1041 or m.chen@northbridge.edu"
              className="w-full min-h-[44px] pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="min-h-[44px] px-5 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            {loading ? 'Checking...' : 'Check Status'}
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span>Quick lookup:</span>
          {['NB-1041', 'NB-1042', 'NB-1043'].map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => {
                setQuery(code);
                void runLookup(code);
              }}
              className="px-2.5 py-1 font-mono font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              {code}
            </button>
          ))}
        </div>

        {error && (
          <p role="alert" className="mt-3 text-xs text-rose-600">
            {error}
          </p>
        )}
      </form>

      {searched && !loading && appointments.length === 0 && !error && (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <p className="text-base font-medium text-slate-900">
            No matching appointments found
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Verify your reference code (for example, NB-1041) or the email you
            used during intake.
          </p>
        </div>
      )}

      {appointments.length > 0 && (
        <div className="space-y-6">
          {appointments.map((appt) => {
            const apptNotifications = notifications.filter(
              (n) => n.appointmentId === appt.id
            );
            return (
              <div
                key={appt.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
                  <div>
                    <p className="font-mono text-xs text-slate-500">
                      {appt.referenceCode} · Student ID {appt.studentId}
                    </p>
                    <h2 className="font-display text-xl font-bold text-slate-900 mt-0.5">
                      {appt.serviceCategory}
                    </h2>
                    <p className="text-sm text-slate-600 mt-0.5">
                      Advisor: {appt.advisorName} · {appt.modality}
                    </p>
                  </div>
                  <StatusIndicator status={appt.status} />
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-4 border-b border-slate-200 text-sm">
                  <div>
                    <dt className="text-slate-500">Student</dt>
                    <dd className="mt-0.5 font-medium text-slate-900">
                      {appt.studentName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Date &amp; Time</dt>
                    <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                      {formatReadableDate(appt.appointmentDate)} · {appt.timeSlot}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Reminders Sent</dt>
                    <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                      {appt.reminderCount}
                    </dd>
                  </div>
                </dl>

                <div className="pt-4">
                  <h3 className="text-sm font-semibold text-slate-900 mb-3">
                    Notification History ({apptNotifications.length})
                  </h3>
                  {apptNotifications.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      No notifications recorded yet.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {apptNotifications.map((ntf) => (
                        <div
                          key={ntf.id}
                          className="border border-slate-200 rounded-xl p-3.5 bg-slate-50 text-sm"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 mb-1">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                              {ntf.channel === 'email' ? (
                                <Mail className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                              ) : (
                                <MessageSquare className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                              )}
                              {ntf.ruleName} ({ntf.channel.toUpperCase()})
                            </span>
                            <span className="tabular-nums text-slate-500">
                              {new Date(ntf.createdAt).toLocaleString()}
                            </span>
                          </div>
                          <p className="text-slate-800">{ntf.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
