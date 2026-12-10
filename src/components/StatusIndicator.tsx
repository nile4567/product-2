import {
  Check,
  CheckCircle2,
  Clock,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { AppointmentStatus } from '../lib/domain';

interface StatusIndicatorProps {
  status: AppointmentStatus;
}

const STATUS_STYLE: Record<
  AppointmentStatus,
  { colorClass: string; label: string }
> = {
  Pending: {
    colorClass: 'text-amber-700',
    label: 'Pending Review',
  },
  Confirmed: {
    colorClass: 'text-emerald-700',
    label: 'Confirmed',
  },
  'Checked In': {
    colorClass: 'text-blue-700',
    label: 'Checked In',
  },
  Completed: {
    colorClass: 'text-slate-600',
    label: 'Completed',
  },
  Cancelled: {
    colorClass: 'text-rose-700',
    label: 'Cancelled',
  },
};

export function StatusIndicator({ status }: StatusIndicatorProps) {
  const cfg = STATUS_STYLE[status] ?? STATUS_STYLE.Pending;

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-sm font-medium whitespace-nowrap ${cfg.colorClass}`}
    >
      {status === 'Pending' && <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />}
      {status === 'Confirmed' && (
        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
      )}
      {status === 'Checked In' && (
        <UserCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
      )}
      {status === 'Completed' && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
      {status === 'Cancelled' && (
        <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
      )}
      <span>{cfg.label}</span>
    </span>
  );
}
