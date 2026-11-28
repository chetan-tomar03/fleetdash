import { StatusBadge } from '../dashboard/StatusBadge';
import type { AlertSeverity, AlertStatus, BreachType } from '../../types/alert';
import type { Tone } from '../../types/dashboard';

const SEVERITY_TONE: Record<AlertSeverity, Tone> = { critical: 'error', warning: 'warning' };
const STATUS_TONE: Record<AlertStatus, Tone> = { active: 'error', acknowledged: 'warning', resolved: 'success' };

export const STATUS_LABEL: Record<AlertStatus, string> = {
  active: 'Active',
  acknowledged: 'Acknowledged',
  resolved: 'Resolved',
};

export const BREACH_LABEL: Record<BreachType, string> = {
  exit: 'Left zone',
  entry: 'Entered zone',
};

export function SeverityBadge({ severity }: { severity: AlertSeverity }) {
  return (
    <StatusBadge tone={SEVERITY_TONE[severity]}>{severity === 'critical' ? 'Critical' : 'Warning'}</StatusBadge>
  );
}

export function AlertStatusBadge({ status }: { status: AlertStatus }) {
  return <StatusBadge tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</StatusBadge>;
}
