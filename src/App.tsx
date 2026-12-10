/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { ActiveRoute, Header } from './components/Header';
import { StaffAdminView } from './components/StaffAdminView';
import { StatusLookupView } from './components/StatusLookupView';
import { StudentIntakeView } from './components/StudentIntakeView';
import {
  Appointment,
  AppointmentStatus,
  AutomationRule,
  NotificationRecord,
} from './lib/domain';

export default function App() {
  const [activeRoute, setActiveRoute] = useState<ActiveRoute>('intake');
  const [lookupCode, setLookupCode] = useState('');
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [rules, setRules] = useState<AutomationRule[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadBootstrap = useCallback(async () => {
    setLoadError(null);
    try {
      const res = await fetch('/api/bootstrap');
      if (!res.ok) throw new Error('Failed to load advising data');
      const data = await res.json();
      setAppointments(data.appointments ?? []);
      setRules(data.rules ?? []);
      setNotifications(data.notifications ?? []);
    } catch {
      setLoadError('Unable to connect to the advising service. Please retry.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBootstrap();
  }, [loadBootstrap]);

  function handleIntakeSubmitted(
    appointment: Appointment,
    createdNotifications: NotificationRecord[]
  ) {
    setAppointments((prev) => [appointment, ...prev]);
    if (createdNotifications.length > 0) {
      setNotifications((prev) => [...createdNotifications, ...prev]);
    }
  }

  function handleCheckStatus(referenceCode: string) {
    setLookupCode(referenceCode);
    setActiveRoute('lookup');
  }

  async function handleStatusChange(id: string, status: AppointmentStatus) {
    const res = await fetch(`/api/appointments/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) throw new Error('Failed to update status');
    const data = await res.json();
    const updated: Appointment = data.appointment;
    const generated: NotificationRecord[] = data.notifications ?? [];

    setAppointments((prev) =>
      prev.map((item) => (item.id === id ? updated : item))
    );
    if (generated.length > 0) {
      setNotifications((prev) => [...generated, ...prev]);
    }
  }

  async function handleSendReminder(id: string) {
    const res = await fetch(`/api/appointments/${id}/remind`, {
      method: 'POST',
    });
    if (!res.ok) throw new Error('Failed to send reminder');
    const data = await res.json();
    const updated: Appointment = data.appointment;
    const generated: NotificationRecord[] = data.notifications ?? [];

    setAppointments((prev) =>
      prev.map((item) => (item.id === id ? updated : item))
    );
    if (generated.length > 0) {
      setNotifications((prev) => [...generated, ...prev]);
    }
  }

  async function handleRunReminderSweep(): Promise<{ triggeredCount: number }> {
    const res = await fetch('/api/automation/run-reminders', {
      method: 'POST',
    });
    if (!res.ok) throw new Error('Failed to run reminder sweep');
    const data = await res.json();
    if (Array.isArray(data.appointments)) {
      setAppointments(data.appointments);
    }
    if (Array.isArray(data.notifications) && data.notifications.length > 0) {
      setNotifications((prev) => [...data.notifications, ...prev]);
    }
    return { triggeredCount: data.triggeredCount ?? 0 };
  }

  async function handleUpdateRule(
    ruleId: string,
    patch: Partial<AutomationRule>
  ) {
    const res = await fetch(`/api/automation/rules/${ruleId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (!res.ok) throw new Error('Failed to update automation rule');
    const data = await res.json();
    setRules((prev) =>
      prev.map((rule) => (rule.id === ruleId ? data.rule : rule))
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 pb-20 md:pb-0">
      <Header activeRoute={activeRoute} onNavigate={setActiveRoute} />

      <main className="flex-1">
        {loading ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-4">
            <div className="h-8 w-64 bg-slate-200 rounded-lg animate-pulse" />
            <div className="h-4 w-96 max-w-full bg-slate-200 rounded-lg animate-pulse" />
            <div className="h-96 w-full bg-white border border-slate-200 rounded-2xl animate-pulse" />
          </div>
        ) : loadError ? (
          <div className="max-w-xl mx-auto px-4 py-16 text-center">
            <div className="bg-white border border-slate-200 rounded-2xl p-8">
              <p className="text-base font-semibold text-slate-900">
                Service Unavailable
              </p>
              <p className="mt-2 text-sm text-slate-600">{loadError}</p>
              <button
                type="button"
                onClick={() => void loadBootstrap()}
                className="mt-5 min-h-[44px] px-5 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium rounded-xl"
              >
                Retry Connection
              </button>
            </div>
          </div>
        ) : activeRoute === 'intake' ? (
          <StudentIntakeView
            onSubmitted={handleIntakeSubmitted}
            onCheckStatus={handleCheckStatus}
          />
        ) : activeRoute === 'lookup' ? (
          <StatusLookupView initialQuery={lookupCode} />
        ) : (
          <StaffAdminView
            activeTab={
              activeRoute === 'admin-automation' ? 'automation' : 'queue'
            }
            onTabChange={(tab) =>
              setActiveRoute(
                tab === 'automation' ? 'admin-automation' : 'admin-queue'
              )
            }
            appointments={appointments}
            rules={rules}
            notifications={notifications}
            onStatusChange={handleStatusChange}
            onSendReminder={handleSendReminder}
            onRunReminderSweep={handleRunReminderSweep}
            onUpdateRule={handleUpdateRule}
          />
        )}
      </main>

      <footer className="hidden md:block border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between text-xs text-slate-500">
          <span>Northbridge University · Student Advising &amp; Support</span>
          <span>North Hall, Suite 200 · advising@northbridge.edu</span>
        </div>
      </footer>
    </div>
  );
}
