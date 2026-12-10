import {
  Appointment,
  AppointmentStatus,
  AutomationRule,
  AutomationTrigger,
  NotificationRecord,
  formatReadableDate,
} from './domain';

export interface AutomationEventInput {
  trigger: AutomationTrigger;
  appointment: Appointment;
  previousStatus?: AppointmentStatus;
  rules: AutomationRule[];
  nowIso: string;
}

export interface AdminMetrics {
  totalAppointments: number;
  pendingCount: number;
  confirmedCount: number;
  checkedInCount: number;
  completedCount: number;
  cancelledCount: number;
  emailSentCount: number;
  smsSentCount: number;
}

export function renderTemplate(
  template: string,
  appointment: Appointment,
  previousStatus?: AppointmentStatus
): string {
  const replacements: Record<string, string> = {
    '{{studentName}}': appointment.studentName,
    '{{studentId}}': appointment.studentId,
    '{{referenceCode}}': appointment.referenceCode,
    '{{serviceCategory}}': appointment.serviceCategory,
    '{{advisorName}}': appointment.advisorName,
    '{{appointmentDate}}': formatReadableDate(appointment.appointmentDate),
    '{{timeSlot}}': appointment.timeSlot,
    '{{modality}}': appointment.modality,
    '{{status}}': appointment.status,
    '{{previousStatus}}': previousStatus ?? appointment.status,
  };

  let output = template;
  for (const [token, value] of Object.entries(replacements)) {
    output = output.split(token).join(value);
  }
  return output;
}

export function evaluateAutomationTriggers(
  input: AutomationEventInput
): NotificationRecord[] {
  const { trigger, appointment, previousStatus, rules, nowIso } = input;
  const generated: NotificationRecord[] = [];

  const matchingRules = rules.filter((rule) => {
    if (!rule.enabled) return false;
    if (rule.trigger !== trigger) return false;
    if (
      trigger === 'on_status_change' &&
      rule.targetStatuses &&
      rule.targetStatuses.length > 0
    ) {
      return rule.targetStatuses.includes(appointment.status);
    }
    return true;
  });

  for (const rule of matchingRules) {
    const baseSuffix = `${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .slice(2, 6)}`;

    if (rule.emailEnabled && appointment.notifyEmail && appointment.email) {
      generated.push({
        id: `ntf-em-${baseSuffix}`,
        appointmentId: appointment.id,
        referenceCode: appointment.referenceCode,
        studentName: appointment.studentName,
        channel: 'email',
        recipient: appointment.email,
        trigger,
        ruleId: rule.id,
        ruleName: rule.name,
        subject: renderTemplate(rule.subjectTemplate, appointment, previousStatus),
        message: renderTemplate(rule.bodyTemplate, appointment, previousStatus),
        deliveryStatus: 'Sent',
        createdAt: nowIso,
      });
    }

    if (rule.smsEnabled && appointment.notifySms && appointment.phone) {
      generated.push({
        id: `ntf-sm-${baseSuffix}`,
        appointmentId: appointment.id,
        referenceCode: appointment.referenceCode,
        studentName: appointment.studentName,
        channel: 'sms',
        recipient: appointment.phone,
        trigger,
        ruleId: rule.id,
        ruleName: rule.name,
        subject: `SMS · ${rule.name}`,
        message: renderTemplate(rule.smsTemplate, appointment, previousStatus),
        deliveryStatus: 'Sent',
        createdAt: nowIso,
      });
    }
  }

  return generated;
}

export function parseAppointmentTimestamp(
  appointmentDate: string,
  timeSlot: string
): number | null {
  const dateParts = appointmentDate.split('-').map(Number);
  if (dateParts.length !== 3 || dateParts.some(Number.isNaN)) return null;
  const [year, month, day] = dateParts;

  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(timeSlot.trim());
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const meridiem = match[3].toUpperCase();

  if (meridiem === 'PM' && hours !== 12) hours += 12;
  if (meridiem === 'AM' && hours === 12) hours = 0;

  return new Date(year, month - 1, day, hours, minutes, 0, 0).getTime();
}

export interface ReminderSweepResult {
  dueNotifications: NotificationRecord[];
  updatedAppointments: Appointment[];
}

export function findAppointmentsNeedingReminders(
  appointments: Appointment[],
  rules: AutomationRule[],
  nowIso: string
): ReminderSweepResult {
  const nowMs = new Date(nowIso).getTime();
  const dueNotifications: NotificationRecord[] = [];
  const updatedAppointments: Appointment[] = [];

  const reminderRules = rules.filter(
    (r) =>
      r.enabled &&
      (r.trigger === 'reminder_24h' || r.trigger === 'reminder_1h')
  );

  for (const appt of appointments) {
    if (appt.status !== 'Confirmed') continue;
    const apptMs = parseAppointmentTimestamp(appt.appointmentDate, appt.timeSlot);
    if (apptMs === null) continue;

    const hoursUntil = (apptMs - nowMs) / (1000 * 60 * 60);
    if (hoursUntil <= 0) continue; // already passed

    const sentTiers = new Set(appt.remindersSentTiers ?? []);
    let apptChanged = false;
    let reminderCount = appt.reminderCount ?? 0;
    let lastReminderSentAt = appt.lastReminderSentAt;

    for (const rule of reminderRules) {
      const leadHours =
        rule.leadTimeHours ?? (rule.trigger === 'reminder_1h' ? 1 : 24);

      if (hoursUntil <= leadHours && !sentTiers.has(rule.trigger)) {
        const notifications = evaluateAutomationTriggers({
          trigger: rule.trigger,
          appointment: appt,
          rules: [rule],
          nowIso,
        });

        if (notifications.length > 0) {
          dueNotifications.push(...notifications);
          sentTiers.add(rule.trigger);
          reminderCount += 1;
          lastReminderSentAt = nowIso;
          apptChanged = true;
        }
      }
    }

    if (apptChanged) {
      updatedAppointments.push({
        ...appt,
        remindersSentTiers: Array.from(sentTiers),
        reminderCount,
        lastReminderSentAt,
        updatedAt: nowIso,
      });
    }
  }

  return { dueNotifications, updatedAppointments };
}

export function computeAdminMetrics(
  appointments: Appointment[],
  notifications: NotificationRecord[]
): AdminMetrics {
  let pendingCount = 0;
  let confirmedCount = 0;
  let checkedInCount = 0;
  let completedCount = 0;
  let cancelledCount = 0;

  for (const appt of appointments) {
    if (appt.status === 'Pending') pendingCount += 1;
    else if (appt.status === 'Confirmed') confirmedCount += 1;
    else if (appt.status === 'Checked In') checkedInCount += 1;
    else if (appt.status === 'Completed') completedCount += 1;
    else if (appt.status === 'Cancelled') cancelledCount += 1;
  }

  let emailSentCount = 0;
  let smsSentCount = 0;
  for (const ntf of notifications) {
    if (ntf.channel === 'email') emailSentCount += 1;
    else if (ntf.channel === 'sms') smsSentCount += 1;
  }

  return {
    totalAppointments: appointments.length,
    pendingCount,
    confirmedCount,
    checkedInCount,
    completedCount,
    cancelledCount,
    emailSentCount,
    smsSentCount,
  };
}
