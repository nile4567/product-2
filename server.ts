import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  ADVISORS,
  APPOINTMENT_STATUSES,
  AVAILABLE_TIME_SLOTS,
  Appointment,
  AppointmentStatus,
  AutomationRule,
  NotificationRecord,
  StoreData,
  getAdvisorForCategory,
} from './src/lib/domain';
import { validateIntakeInput } from './src/lib/validation';
import {
  evaluateAutomationTriggers,
  findAppointmentsNeedingReminders,
} from './src/lib/automation';
import { createSeedStore } from './src/lib/seed';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

function ensureStore(): StoreData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const seeded = createSeedStore();
    fs.writeFileSync(STORE_PATH, JSON.stringify(seeded, null, 2), 'utf-8');
    return seeded;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as StoreData;
    if (
      Array.isArray(parsed.appointments) &&
      Array.isArray(parsed.rules) &&
      Array.isArray(parsed.notifications)
    ) {
      return parsed;
    }
  } catch {
    // Fall back to fresh seed store if file is corrupted
  }
  const seeded = createSeedStore();
  fs.writeFileSync(STORE_PATH, JSON.stringify(seeded, null, 2), 'utf-8');
  return seeded;
}

function saveStore(store: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tempPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(store, null, 2), 'utf-8');
  fs.renameSync(tempPath, STORE_PATH);
}

async function dispatchOutboundWebhooks(
  records: NotificationRecord[]
): Promise<NotificationRecord[]> {
  const emailWebhook = process.env.EMAIL_WEBHOOK_URL?.trim();
  const smsWebhook = process.env.SMS_WEBHOOK_URL?.trim();

  if (!emailWebhook && !smsWebhook) {
    return records;
  }

  return Promise.all(
    records.map(async (record) => {
      const targetUrl = record.channel === 'email' ? emailWebhook : smsWebhook;
      if (!targetUrl) return record;
      try {
        const res = await fetch(targetUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(record),
        });
        return {
          ...record,
          deliveryStatus: res.ok ? 'Webhook Dispatched' : 'Failed',
        };
      } catch {
        return {
          ...record,
          deliveryStatus: 'Failed',
        };
      }
    })
  );
}

function generateReferenceCode(existing: Appointment[]): string {
  let maxNum = 1045;
  for (const appt of existing) {
    const match = /^NB-(\d+)$/.exec(appt.referenceCode);
    if (match) {
      const n = Number(match[1]);
      if (n > maxNum) maxNum = n;
    }
  }
  return `NB-${maxNum + 1}`;
}

async function runReminderSweep(store: StoreData): Promise<{
  triggeredCount: number;
  notifications: NotificationRecord[];
}> {
  const nowIso = new Date().toISOString();
  const { dueNotifications, updatedAppointments } =
    findAppointmentsNeedingReminders(store.appointments, store.rules, nowIso);

  if (dueNotifications.length === 0) {
    return { triggeredCount: 0, notifications: [] };
  }

  const dispatched = await dispatchOutboundWebhooks(dueNotifications);
  const updatedById = new Map(updatedAppointments.map((a) => [a.id, a]));

  store.appointments = store.appointments.map(
    (appt) => updatedById.get(appt.id) ?? appt
  );
  store.notifications = [...dispatched, ...store.notifications];
  saveStore(store);

  return {
    triggeredCount: dispatched.length,
    notifications: dispatched,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json());

  let store = ensureStore();

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  app.get('/api/bootstrap', (_req, res) => {
    store = ensureStore();
    res.json({
      advisors: ADVISORS,
      timeSlots: AVAILABLE_TIME_SLOTS,
      appointments: store.appointments,
      rules: store.rules,
      notifications: store.notifications,
    });
  });

  app.get('/api/appointments', (req, res) => {
    store = ensureStore();
    const statusFilter =
      typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const search =
      typeof req.query.search === 'string'
        ? req.query.search.trim().toLowerCase()
        : '';
    const lookup =
      typeof req.query.lookup === 'string'
        ? req.query.lookup.trim().toLowerCase()
        : '';

    let items = store.appointments;

    if (lookup) {
      items = items.filter(
        (appt) =>
          appt.referenceCode.toLowerCase() === lookup ||
          appt.email.toLowerCase() === lookup ||
          appt.studentId.toLowerCase() === lookup
      );
      return res.json({
        appointments: items,
        notifications: store.notifications.filter((n) =>
          items.some((a) => a.id === n.appointmentId)
        ),
      });
    }

    if (statusFilter && statusFilter !== 'All') {
      items = items.filter((appt) => appt.status === statusFilter);
    }

    if (search) {
      items = items.filter(
        (appt) =>
          appt.studentName.toLowerCase().includes(search) ||
          appt.studentId.toLowerCase().includes(search) ||
          appt.referenceCode.toLowerCase().includes(search) ||
          appt.email.toLowerCase().includes(search) ||
          appt.serviceCategory.toLowerCase().includes(search) ||
          appt.advisorName.toLowerCase().includes(search)
      );
    }

    res.json({ appointments: items });
  });

  app.post('/api/appointments', async (req, res) => {
    store = ensureStore();
    const nowIso = new Date().toISOString();
    const validation = validateIntakeInput(req.body, nowIso);

    if (!validation.valid) {
      return res.status(400).json({
        error: 'Please review the highlighted intake fields.',
        errors: validation.errors,
      });
    }

    const { normalized } = validation;
    const defaultAdvisor = getAdvisorForCategory(normalized.serviceCategory);
    const advisorName = normalized.advisorName || defaultAdvisor.name;
    const referenceCode = generateReferenceCode(store.appointments);

    const newAppointment: Appointment = {
      id: `appt-${Date.now().toString(36)}`,
      referenceCode,
      studentName: normalized.studentName,
      studentId: normalized.studentId,
      email: normalized.email,
      phone: normalized.phone,
      serviceCategory: normalized.serviceCategory,
      advisorName,
      appointmentDate: normalized.appointmentDate,
      timeSlot: normalized.timeSlot,
      modality: normalized.modality,
      notes: normalized.notes,
      notifyEmail: normalized.notifyEmail,
      notifySms: normalized.notifySms,
      status: 'Pending',
      createdAt: nowIso,
      updatedAt: nowIso,
      lastReminderSentAt: null,
      reminderCount: 0,
      remindersSentTiers: [],
    };

    const rawNotifications = evaluateAutomationTriggers({
      trigger: 'on_intake_created',
      appointment: newAppointment,
      rules: store.rules,
      nowIso,
    });
    const notifications = await dispatchOutboundWebhooks(rawNotifications);

    store.appointments = [newAppointment, ...store.appointments];
    store.notifications = [...notifications, ...store.notifications];
    saveStore(store);

    res.status(201).json({
      appointment: newAppointment,
      notifications,
    });
  });

  app.patch('/api/appointments/:id/status', async (req, res) => {
    store = ensureStore();
    const { id } = req.params;
    const nextStatus = req.body?.status as AppointmentStatus;

    if (!APPOINTMENT_STATUSES.includes(nextStatus)) {
      return res.status(400).json({ error: 'Invalid appointment status.' });
    }

    const index = store.appointments.findIndex((a) => a.id === id);
    if (index === -1) {
      return res.status(404).json({ error: 'Appointment not found.' });
    }

    const existing = store.appointments[index];
    const previousStatus = existing.status;
    if (previousStatus === nextStatus) {
      return res.json({ appointment: existing, notifications: [] });
    }

    const nowIso = new Date().toISOString();
    const updated: Appointment = {
      ...existing,
      status: nextStatus,
      updatedAt: nowIso,
    };

    const rawNotifications = evaluateAutomationTriggers({
      trigger: 'on_status_change',
      appointment: updated,
      previousStatus,
      rules: store.rules,
      nowIso,
    });
    const notifications = await dispatchOutboundWebhooks(rawNotifications);

    store.appointments[index] = updated;
    store.notifications = [...notifications, ...store.notifications];
    saveStore(store);

    res.json({
      appointment: updated,
      notifications,
    });
  });

  app.post('/api/appointments/:id/remind', async (req, res) => {
    store = ensureStore();
    const { id } = req.params;
    const index = store.appointments.findIndex((a) => a.id === id);
    if (index === -1) {
      return res.status(404).json({ error: 'Appointment not found.' });
    }

    const existing = store.appointments[index];
    const nowIso = new Date().toISOString();
    const rawNotifications = evaluateAutomationTriggers({
      trigger: 'manual_reminder',
      appointment: existing,
      rules: store.rules,
      nowIso,
    });
    const notifications = await dispatchOutboundWebhooks(rawNotifications);

    const updated: Appointment = {
      ...existing,
      lastReminderSentAt:
        notifications.length > 0 ? nowIso : existing.lastReminderSentAt,
      reminderCount: existing.reminderCount + (notifications.length > 0 ? 1 : 0),
      updatedAt: nowIso,
    };

    store.appointments[index] = updated;
    store.notifications = [...notifications, ...store.notifications];
    saveStore(store);

    res.json({
      appointment: updated,
      notifications,
    });
  });

  app.post('/api/automation/run-reminders', async (_req, res) => {
    store = ensureStore();
    const result = await runReminderSweep(store);
    res.json({
      triggeredCount: result.triggeredCount,
      notifications: result.notifications,
      appointments: store.appointments,
    });
  });

  app.patch('/api/automation/rules/:id', (req, res) => {
    store = ensureStore();
    const { id } = req.params;
    const index = store.rules.findIndex((r) => r.id === id);
    if (index === -1) {
      return res.status(404).json({ error: 'Automation rule not found.' });
    }

    const current = store.rules[index];
    const patch = req.body ?? {};
    const updated: AutomationRule = {
      ...current,
      enabled:
        typeof patch.enabled === 'boolean' ? patch.enabled : current.enabled,
      emailEnabled:
        typeof patch.emailEnabled === 'boolean'
          ? patch.emailEnabled
          : current.emailEnabled,
      smsEnabled:
        typeof patch.smsEnabled === 'boolean'
          ? patch.smsEnabled
          : current.smsEnabled,
      leadTimeHours:
        typeof patch.leadTimeHours === 'number' && patch.leadTimeHours > 0
          ? patch.leadTimeHours
          : current.leadTimeHours,
      subjectTemplate:
        typeof patch.subjectTemplate === 'string' &&
        patch.subjectTemplate.trim().length > 0
          ? patch.subjectTemplate.trim()
          : current.subjectTemplate,
      bodyTemplate:
        typeof patch.bodyTemplate === 'string' &&
        patch.bodyTemplate.trim().length > 0
          ? patch.bodyTemplate.trim()
          : current.bodyTemplate,
      smsTemplate:
        typeof patch.smsTemplate === 'string' &&
        patch.smsTemplate.trim().length > 0
          ? patch.smsTemplate.trim()
          : current.smsTemplate,
    };

    store.rules[index] = updated;
    saveStore(store);

    res.json({ rule: updated });
  });

  app.get('/api/notifications', (_req, res) => {
    store = ensureStore();
    res.json({ notifications: store.notifications });
  });

  // Automated reminder sweep every 60 seconds
  const interval = setInterval(() => {
    store = ensureStore();
    void runReminderSweep(store);
  }, 60_000);
  interval.unref();

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Northbridge Student Intake server running on port ${port}`);
  });
}

void startServer();
