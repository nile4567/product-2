import { useMemo, useState } from 'react';
import {
  BellRing,
  ChevronRight,
  Mail,
  MessageSquare,
  RefreshCw,
  Search,
  Send,
  X,
} from 'lucide-react';
import {
  APPOINTMENT_STATUSES,
  Appointment,
  AppointmentStatus,
  AutomationRule,
  NotificationRecord,
  formatReadableDate,
} from '../lib/domain';
import { computeAdminMetrics } from '../lib/automation';
import { StatusIndicator } from './StatusIndicator';

interface StaffAdminViewProps {
  activeTab: 'queue' | 'automation';
  onTabChange: (tab: 'queue' | 'automation') => void;
  appointments: Appointment[];
  rules: AutomationRule[];
  notifications: NotificationRecord[];
  onStatusChange: (id: string, status: AppointmentStatus) => Promise<void>;
  onSendReminder: (id: string) => Promise<void>;
  onRunReminderSweep: () => Promise<{ triggeredCount: number }>;
  onUpdateRule: (
    ruleId: string,
    patch: Partial<AutomationRule>
  ) => Promise<void>;
}

export function StaffAdminView({
  activeTab,
  onTabChange,
  appointments,
  rules,
  notifications,
  onStatusChange,
  onSendReminder,
  onRunReminderSweep,
  onUpdateRule,
}: StaffAdminViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | AppointmentStatus>(
    'All'
  );
  const [channelFilter, setChannelFilter] = useState<'all' | 'email' | 'sms'>(
    'all'
  );
  const [selectedApptId, setSelectedApptId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [sweepBusy, setSweepBusy] = useState(false);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [draftSubject, setDraftSubject] = useState('');
  const [draftBody, setDraftBody] = useState('');
  const [draftSms, setDraftSms] = useState('');

  const metrics = useMemo(
    () => computeAdminMetrics(appointments, notifications),
    [appointments, notifications]
  );

  const filteredAppointments = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return appointments.filter((appt) => {
      if (statusFilter !== 'All' && appt.status !== statusFilter) return false;
      if (!q) return true;
      return (
        appt.studentName.toLowerCase().includes(q) ||
        appt.studentId.toLowerCase().includes(q) ||
        appt.referenceCode.toLowerCase().includes(q) ||
        appt.email.toLowerCase().includes(q) ||
        appt.serviceCategory.toLowerCase().includes(q) ||
        appt.advisorName.toLowerCase().includes(q)
      );
    });
  }, [appointments, searchTerm, statusFilter]);

  const filteredNotifications = useMemo(() => {
    if (channelFilter === 'all') return notifications;
    return notifications.filter((n) => n.channel === channelFilter);
  }, [notifications, channelFilter]);

  const selectedAppointment = useMemo(
    () => appointments.find((a) => a.id === selectedApptId) ?? null,
    [appointments, selectedApptId]
  );

  const selectedApptNotifications = useMemo(() => {
    if (!selectedAppointment) return [];
    return notifications.filter(
      (n) => n.appointmentId === selectedAppointment.id
    );
  }, [notifications, selectedAppointment]);

  async function handleStatusSelect(id: string, nextStatus: AppointmentStatus) {
    setBusyId(id);
    setBannerMessage(null);
    try {
      await onStatusChange(id, nextStatus);
      setBannerMessage(
        `Status updated to ${nextStatus}. Automated email/SMS status alerts processed.`
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleTriggerReminder(id: string) {
    setBusyId(id);
    setBannerMessage(null);
    try {
      await onSendReminder(id);
      setBannerMessage('Manual appointment reminder dispatched to student.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleSweep() {
    setSweepBusy(true);
    setBannerMessage(null);
    try {
      const res = await onRunReminderSweep();
      setBannerMessage(
        res.triggeredCount > 0
          ? `Reminder sweep dispatched ${res.triggeredCount} scheduled email/SMS notification(s).`
          : 'Reminder sweep complete: all upcoming confirmed appointments are already up to date.'
      );
    } finally {
      setSweepBusy(false);
    }
  }

  function startEditingRule(rule: AutomationRule) {
    setEditingRuleId(rule.id);
    setDraftSubject(rule.subjectTemplate);
    setDraftBody(rule.bodyTemplate);
    setDraftSms(rule.smsTemplate);
  }

  async function saveRuleTemplates(ruleId: string) {
    await onUpdateRule(ruleId, {
      subjectTemplate: draftSubject,
      bodyTemplate: draftBody,
      smsTemplate: draftSms,
    });
    setEditingRuleId(null);
    setBannerMessage('Automation template saved.');
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Staff Advising Console
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Triage student intake requests, update appointment statuses, and
            manage automated email &amp; SMS alerts.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSweep}
          disabled={sweepBusy}
          className="min-h-[44px] px-4 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-medium rounded-xl inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          <RefreshCw
            className={`w-4 h-4 ${sweepBusy ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{sweepBusy ? 'Running Sweep...' : 'Run Reminder Sweep'}</span>
        </button>
      </div>

      {bannerMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 px-4 py-3 bg-blue-50 border border-blue-200 rounded-xl text-sm text-blue-900"
        >
          <span>{bannerMessage}</span>
          <button
            type="button"
            onClick={() => setBannerMessage(null)}
            aria-label="Dismiss notification banner"
            className="p-1 text-blue-700 hover:text-blue-900 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Full-Width 4-Column KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Total Intake Queue</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {metrics.totalAppointments}
          </p>
          <p className="mt-1 text-xs text-slate-500">All student requests</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Pending Review</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-amber-700 tabular-nums">
            {metrics.pendingCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">Awaiting confirmation</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">
            Confirmed &amp; Checked In
          </p>
          <p className="mt-1.5 font-display text-2xl font-bold text-emerald-700 tabular-nums">
            {metrics.confirmedCount + metrics.checkedInCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">Active upcoming slots</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">
            Automated Alerts Sent
          </p>
          <p className="mt-1.5 font-display text-2xl font-bold text-blue-700 tabular-nums">
            {metrics.emailSentCount + metrics.smsSentCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {metrics.emailSentCount} email · {metrics.smsSentCount} SMS
          </p>
        </div>
      </div>

      {/* Workspace Sub-Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl w-full sm:w-fit">
        <button
          type="button"
          onClick={() => onTabChange('queue')}
          className={`flex-1 sm:flex-none min-h-[40px] px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap text-center ${
            activeTab === 'queue'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Queue ({appointments.length})
        </button>
        <button
          type="button"
          onClick={() => onTabChange('automation')}
          className={`flex-1 sm:flex-none min-h-[40px] px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap text-center ${
            activeTab === 'automation'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Automation &amp; Outbox ({notifications.length})
        </button>
      </div>

      {activeTab === 'queue' ? (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          {/* Search & Status Filter Toolbar */}
          <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search appointments"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search student, ID, ref code, or advisor..."
                className="w-full min-h-[44px] pl-10 pr-4 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
              {(['All', ...APPOINTMENT_STATUSES] as const).map((status) => {
                const active = statusFilter === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`min-h-[40px] px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    {status}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredAppointments.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-base font-medium text-slate-900">
                No appointments match your filter
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Try clearing the search query or switching the status filter.
              </p>
              {(searchTerm || statusFilter !== 'All') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setStatusFilter('All');
                  }}
                  className="mt-4 min-h-[40px] px-4 py-2 text-sm font-medium text-blue-700 border border-blue-200 rounded-xl hover:bg-blue-50"
                >
                  Reset Filters
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Desktop High-Density Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                      <th className="py-3 px-4">Ref</th>
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-4">Service &amp; Advisor</th>
                      <th className="py-3 px-4">Date &amp; Slot</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {filteredAppointments.map((appt) => (
                      <tr
                        key={appt.id}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="py-3.5 px-4 font-mono text-xs font-medium text-slate-700 whitespace-nowrap">
                          {appt.referenceCode}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-medium text-slate-900">
                            {appt.studentName}
                          </div>
                          <div className="text-xs text-slate-500">
                            <span className="font-mono">{appt.studentId}</span>{' '}
                            · {appt.email}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-medium text-slate-900">
                            {appt.serviceCategory}
                          </div>
                          <div className="text-xs text-slate-500">
                            {appt.advisorName} · {appt.modality}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                          <div className="text-slate-900">
                            {formatReadableDate(appt.appointmentDate)}
                          </div>
                          <div className="text-xs text-slate-500">
                            {appt.timeSlot} · {appt.reminderCount} reminder(s)
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex flex-col gap-1.5">
                            <StatusIndicator status={appt.status} />
                            <select
                              aria-label={`Update status for ${appt.studentName}`}
                              value={appt.status}
                              disabled={busyId === appt.id}
                              onChange={(e) =>
                                void handleStatusSelect(
                                  appt.id,
                                  e.target.value as AppointmentStatus
                                )
                              }
                              className="text-xs bg-white border border-slate-300 rounded-lg px-2 py-1 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
                            >
                              {APPOINTMENT_STATUSES.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={busyId === appt.id}
                              onClick={() => void handleTriggerReminder(appt.id)}
                              aria-label={`Send reminder to ${appt.studentName}`}
                              className="min-h-[36px] px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg inline-flex items-center gap-1.5 transition-colors"
                            >
                              <Send className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Remind</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedApptId(appt.id)}
                              aria-label={`View details for ${appt.studentName}`}
                              className="min-h-[36px] px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg inline-flex items-center gap-1 transition-colors"
                            >
                              <span>Details</span>
                              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Tappable Card List */}
              <div className="md:hidden divide-y divide-slate-200">
                {filteredAppointments.map((appt) => (
                  <div key={appt.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-mono text-xs text-slate-500">
                          {appt.referenceCode} · {appt.studentId}
                        </p>
                        <p className="font-medium text-slate-900">
                          {appt.studentName}
                        </p>
                        <p className="text-xs text-slate-600">
                          {appt.serviceCategory} · {appt.advisorName}
                        </p>
                      </div>
                      <StatusIndicator status={appt.status} />
                    </div>

                    <div className="text-xs text-slate-600 tabular-nums">
                      {formatReadableDate(appt.appointmentDate)} ·{' '}
                      {appt.timeSlot} · {appt.modality}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <select
                        aria-label={`Update status for ${appt.studentName}`}
                        value={appt.status}
                        disabled={busyId === appt.id}
                        onChange={(e) =>
                          void handleStatusSelect(
                            appt.id,
                            e.target.value as AppointmentStatus
                          )
                        }
                        className="min-h-[44px] flex-1 text-xs bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-800"
                      >
                        {APPOINTMENT_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={busyId === appt.id}
                        onClick={() => void handleTriggerReminder(appt.id)}
                        className="min-h-[44px] px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-xl"
                      >
                        Remind
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedApptId(appt.id)}
                        className="min-h-[44px] px-3.5 py-2 text-xs font-medium text-blue-700 bg-blue-50 rounded-xl"
                      >
                        Details
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      ) : (
        /* Automation Rules & Notification Outbox Tab */
        <div className="space-y-6">
          {/* Automation Rules */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
            <div className="mb-4">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Automation Trigger Rules
              </h2>
              <p className="text-sm text-slate-600">
                Control when automated Email and SMS notifications dispatch to
                students.
              </p>
            </div>

            <div className="divide-y divide-slate-200">
              {rules.map((rule) => {
                const isEditing = editingRuleId === rule.id;
                return (
                  <div key={rule.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="max-w-xl">
                        <div className="flex items-center gap-2.5">
                          <BellRing
                            className={`w-4 h-4 ${
                              rule.enabled ? 'text-blue-700' : 'text-slate-400'
                            }`}
                            aria-hidden="true"
                          />
                          <h3 className="font-medium text-slate-900">
                            {rule.name}
                          </h3>
                          <span className="text-xs text-slate-500">
                            · {rule.enabled ? 'Active' : 'Paused'}
                          </span>
                        </div>
                        <p className="mt-1 text-xs sm:text-sm text-slate-600">
                          {rule.description}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <label className="inline-flex items-center gap-2 min-h-[40px] px-3 py-1.5 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 cursor-pointer hover:bg-slate-50">
                          <input
                            type="checkbox"
                            checked={rule.enabled}
                            onChange={(e) =>
                              void onUpdateRule(rule.id, {
                                enabled: e.target.checked,
                              })
                            }
                            className="h-4 w-4 rounded border-slate-300 text-blue-700"
                          />
                          <span>Rule Enabled</span>
                        </label>

                        <label className="inline-flex items-center gap-2 min-h-[40px] px-3 py-1.5 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 cursor-pointer hover:bg-slate-50">
                          <input
                            type="checkbox"
                            checked={rule.emailEnabled}
                            onChange={(e) =>
                              void onUpdateRule(rule.id, {
                                emailEnabled: e.target.checked,
                              })
                            }
                            className="h-4 w-4 rounded border-slate-300 text-blue-700"
                          />
                          <span>Email</span>
                        </label>

                        <label className="inline-flex items-center gap-2 min-h-[40px] px-3 py-1.5 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 cursor-pointer hover:bg-slate-50">
                          <input
                            type="checkbox"
                            checked={rule.smsEnabled}
                            onChange={(e) =>
                              void onUpdateRule(rule.id, {
                                smsEnabled: e.target.checked,
                              })
                            }
                            className="h-4 w-4 rounded border-slate-300 text-blue-700"
                          />
                          <span>SMS</span>
                        </label>

                        <button
                          type="button"
                          onClick={() =>
                            isEditing
                              ? setEditingRuleId(null)
                              : startEditingRule(rule)
                          }
                          className="min-h-[40px] px-3 py-1.5 text-xs font-medium text-blue-700 border border-blue-200 rounded-xl hover:bg-blue-50"
                        >
                          {isEditing ? 'Cancel' : 'Edit Template'}
                        </button>
                      </div>
                    </div>

                    {isEditing && (
                      <div className="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Email Subject Template
                          </label>
                          <input
                            type="text"
                            value={draftSubject}
                            onChange={(e) => setDraftSubject(e.target.value)}
                            className="w-full min-h-[40px] px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Email Body Template
                          </label>
                          <textarea
                            rows={2}
                            value={draftBody}
                            onChange={(e) => setDraftBody(e.target.value)}
                            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            SMS Text Template
                          </label>
                          <textarea
                            rows={2}
                            value={draftSms}
                            onChange={(e) => setDraftSms(e.target.value)}
                            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                          />
                        </div>
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => void saveRuleTemplates(rule.id)}
                            className="min-h-[40px] px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium rounded-lg"
                          >
                            Save Template
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Outbox Log */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Email &amp; SMS Notification Outbox
                </h2>
                <p className="text-sm text-slate-600">
                  Every automated confirmation, status update, and reminder sent
                  to students.
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl w-fit">
                {(['all', 'email', 'sms'] as const).map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setChannelFilter(ch)}
                    className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                      channelFilter === ch
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {ch === 'all'
                      ? 'All Channels'
                      : ch === 'email'
                      ? 'Email Only'
                      : 'SMS Only'}
                  </button>
                ))}
              </div>
            </div>

            {filteredNotifications.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No notifications recorded for this channel filter yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {filteredNotifications.map((ntf) => (
                  <div key={ntf.id} className="p-4 sm:p-5 hover:bg-slate-50/70">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 mb-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                          {ntf.channel === 'email' ? (
                            <Mail className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                          ) : (
                            <MessageSquare className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                          )}
                          {ntf.channel.toUpperCase()}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-slate-700">
                          {ntf.recipient}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{ntf.studentName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{ntf.referenceCode}</span>
                      </div>
                      <div className="flex items-center gap-2 tabular-nums">
                        <span className="font-medium text-emerald-700">
                          {ntf.deliveryStatus}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{new Date(ntf.createdAt).toLocaleString()}</span>
                      </div>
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
        </div>
      )}

      {/* Appointment Detail Drawer Modal */}
      {selectedAppointment && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="drawer-title"
          className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs flex justify-end"
        >
          <div className="w-full max-w-lg bg-white h-full overflow-y-auto border-l border-slate-200 p-6 flex flex-col gap-6">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <p className="font-mono text-xs text-slate-500">
                  {selectedAppointment.referenceCode} ·{' '}
                  {selectedAppointment.studentId}
                </p>
                <h2
                  id="drawer-title"
                  className="font-display text-xl font-bold text-slate-900 mt-0.5"
                >
                  {selectedAppointment.studentName}
                </h2>
                <div className="mt-2">
                  <StatusIndicator status={selectedAppointment.status} />
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApptId(null)}
                aria-label="Close appointment details"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-slate-500">Service</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {selectedAppointment.serviceCategory}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Advisor</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {selectedAppointment.advisorName}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Scheduled Slot</dt>
                <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                  {formatReadableDate(selectedAppointment.appointmentDate)} ·{' '}
                  {selectedAppointment.timeSlot}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Format</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {selectedAppointment.modality}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Email</dt>
                <dd className="mt-0.5 font-mono text-xs text-slate-800 break-all">
                  {selectedAppointment.email}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">SMS Phone</dt>
                <dd className="mt-0.5 font-mono text-xs text-slate-800">
                  {selectedAppointment.phone || 'Not provided'}
                </dd>
              </div>
            </dl>

            <div>
              <h3 className="text-xs font-medium text-slate-500 mb-1.5">
                Student Intake Notes
              </h3>
              <p className="text-sm text-slate-800 bg-slate-50 border border-slate-200 rounded-xl p-3.5 leading-relaxed">
                {selectedAppointment.notes || 'No notes provided.'}
              </p>
            </div>

            <div>
              <h3 className="text-xs font-medium text-slate-500 mb-2">
                Update Status (triggers Email/SMS alert)
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {APPOINTMENT_STATUSES.map((status) => (
                  <button
                    key={status}
                    type="button"
                    disabled={
                      busyId === selectedAppointment.id ||
                      selectedAppointment.status === status
                    }
                    onClick={() =>
                      void handleStatusSelect(selectedAppointment.id, status)
                    }
                    className={`min-h-[40px] px-3 py-2 text-xs font-medium rounded-xl border transition-colors ${
                      selectedAppointment.status === status
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              disabled={busyId === selectedAppointment.id}
              onClick={() =>
                void handleTriggerReminder(selectedAppointment.id)
              }
              className="min-h-[44px] w-full px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium rounded-xl inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>Send Immediate Reminder</span>
            </button>

            <div className="pt-4 border-t border-slate-200">
              <h3 className="font-display text-sm font-semibold text-slate-900 mb-3">
                Sent Notifications ({selectedApptNotifications.length})
              </h3>
              {selectedApptNotifications.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No notifications sent for this appointment yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {selectedApptNotifications.map((ntf) => (
                    <div
                      key={ntf.id}
                      className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    >
                      <div className="flex items-center justify-between gap-2 text-slate-600 mb-1">
                        <span className="font-semibold text-slate-900">
                          {ntf.channel.toUpperCase()} · {ntf.ruleName}
                        </span>
                        <span className="tabular-nums">
                          {new Date(ntf.createdAt).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="text-slate-700 leading-relaxed">
                        {ntf.message}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
