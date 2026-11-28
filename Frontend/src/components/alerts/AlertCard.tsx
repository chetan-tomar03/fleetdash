import { memo } from 'react';
import { formatDateTime, formatRelative } from '../../lib/time';
import type { GeofenceAlert } from '../../types/alert';
import { AlertActions } from './AlertActions';
import { AlertStatusBadge, BREACH_LABEL, SeverityBadge } from './AlertBadges';

interface AlertCardProps {
  alert: GeofenceAlert;
  now: number; // ms; passed in so every card shares one clock
}

// Compact alert for side panels. memo: only re-renders when its alert or the clock changes.
export const AlertCard = memo(function AlertCard({ alert, now }: AlertCardProps) {
  const verb = alert.breachType === 'exit' ? 'left' : 'entered';

  return (
    <li className={`fd-alertcard fd-alertcard--${alert.severity}${alert.status === 'active' ? ' is-active' : ''}`}>
      <div className="fd-alertcard__top">
        <SeverityBadge severity={alert.severity} />
        <AlertStatusBadge status={alert.status} />
        <time className="fd-alertcard__time" dateTime={alert.occurredAt} title={formatDateTime(alert.occurredAt)}>
          {formatRelative(alert.occurredAt, now)}
        </time>
      </div>
      <p className="fd-alertcard__title">
        <strong>{alert.vehicle.name}</strong> {verb} <em>{alert.zoneName}</em>
      </p>
      <p className="fd-alertcard__meta">
        {alert.vehicle.plate}
        {alert.vehicle.driver ? ` · ${alert.vehicle.driver}` : ''} · {BREACH_LABEL[alert.breachType]}
      </p>
      <AlertActions alert={alert} />
    </li>
  );
});
