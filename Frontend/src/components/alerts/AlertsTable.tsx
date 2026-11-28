import { memo } from 'react';
import { formatCoordinate } from '../../lib/geo';
import { formatDateTime, formatRelative } from '../../lib/time';
import type { GeofenceAlert } from '../../types/alert';
import { AlertActions } from './AlertActions';
import { AlertStatusBadge, BREACH_LABEL, SeverityBadge } from './AlertBadges';

interface AlertRowProps {
  alert: GeofenceAlert;
  now: number;
}

const AlertRow = memo(function AlertRow({ alert, now }: AlertRowProps) {
  const handledBy =
    alert.status === 'resolved' && alert.resolvedBy
      ? `Resolved by ${alert.resolvedBy}`
      : alert.acknowledgedBy
        ? `Acknowledged by ${alert.acknowledgedBy}`
        : null;

  return (
    <tr className={alert.status === 'active' ? 'is-active' : undefined}>
      <td>
        <SeverityBadge severity={alert.severity} />
      </td>
      <td>
        <strong>{alert.vehicle.name}</strong>
        <div className="fd-cell-sub">
          {alert.vehicle.plate}
          {alert.vehicle.driver ? ` · ${alert.vehicle.driver}` : ''}
        </div>
      </td>
      <td>
        {alert.zoneName}
        <div className="fd-cell-sub">{BREACH_LABEL[alert.breachType]}</div>
      </td>
      <td>
        <time dateTime={alert.occurredAt}>{formatDateTime(alert.occurredAt)}</time>
        <div className="fd-cell-sub">{formatRelative(alert.occurredAt, now)}</div>
      </td>
      <td>
        {formatCoordinate(alert.lat, alert.lng)}
        <div className="fd-cell-sub">{alert.speedKmh > 0 ? `${alert.speedKmh} km/h` : 'Stationary'}</div>
      </td>
      <td>
        <AlertStatusBadge status={alert.status} />
        {handledBy && <div className="fd-cell-sub">{handledBy}</div>}
      </td>
      <td>
        <AlertActions alert={alert} />
      </td>
    </tr>
  );
});

interface AlertsTableProps {
  alerts: readonly GeofenceAlert[];
  now: number;
}

export function AlertsTable({ alerts, now }: AlertsTableProps) {
  return (
    <div className="fd-table-wrap">
      <table className="fd-table fd-alerttable">
        <thead>
          <tr>
            <th scope="col">Severity</th>
            <th scope="col">Vehicle</th>
            <th scope="col">Geofence</th>
            <th scope="col">Time</th>
            <th scope="col">Location</th>
            <th scope="col">Status</th>
            <th scope="col">Actions</th>
          </tr>
        </thead>
        <tbody>
          {alerts.map((alert) => (
            <AlertRow key={alert.id} alert={alert} now={now} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
