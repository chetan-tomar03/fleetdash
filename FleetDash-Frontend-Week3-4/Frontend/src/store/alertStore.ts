import { MAX_ALERTS_IN_MEMORY } from '../config/constants';
import type { AlertStatus, GeofenceAlert } from '../types/alert';
import type { LoadStatus } from '../types/api';
import { createStore } from './createStore';

export interface AlertState {
  alerts: readonly GeofenceAlert[]; // newest first
  // vehicleId -> worst unresolved status. The map layer reads this every frame.
  breaches: ReadonlyMap<number, AlertStatus>;
  breachedZones: ReadonlySet<string>; // geofence ids that have an unresolved alert
  activeCount: number; // alerts with status "active"
  unseen: number; // new alerts since the user last opened the alerts UI
  pendingIds: readonly string[]; // alerts with an acknowledge/resolve request in flight
  status: LoadStatus;
  error: string | null;
}

export const alertStore = createStore<AlertState>({
  alerts: [],
  breaches: new Map(),
  breachedZones: new Set(),
  activeCount: 0,
  unseen: 0,
  pendingIds: [],
  status: 'idle',
  error: null,
});

type DerivedAlertState = Pick<AlertState, 'alerts' | 'breaches' | 'breachedZones' | 'activeCount'>;

function derive(alerts: readonly GeofenceAlert[]): DerivedAlertState {
  const breaches = new Map<number, AlertStatus>();
  const breachedZones = new Set<string>();
  let activeCount = 0;
  for (const alert of alerts) {
    if (alert.status === 'active') activeCount += 1;
    if (alert.status === 'resolved') continue;
    breachedZones.add(alert.geofenceId);
    // "active" wins over "acknowledged" when a vehicle has both.
    if (breaches.get(alert.vehicle.id) !== 'active') {
      breaches.set(alert.vehicle.id, alert.status);
    }
  }
  return { alerts, breaches, breachedZones, activeCount };
}

function sortAndCap(alerts: GeofenceAlert[]): GeofenceAlert[] {
  alerts.sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt));
  return alerts.length > MAX_ALERTS_IN_MEMORY ? alerts.slice(0, MAX_ALERTS_IN_MEMORY) : alerts;
}

export function setAlertsLoading(): void {
  alertStore.setState({ status: 'loading', error: null });
}

export function setAlertsError(message: string): void {
  alertStore.setState({ status: 'error', error: message });
}

// Replaces everything (initial load, and re-sync after a socket reconnect).
// Alerts that arrived over the socket while the request was still in flight are kept.
export function replaceAlerts(items: readonly GeofenceAlert[]): void {
  const incomingIds = new Set(items.map((item) => item.id));
  const newestIncoming = items.reduce((max, item) => Math.max(max, Date.parse(item.occurredAt)), 0);
  const arrivedMeanwhile =
    items.length === 0
      ? []
      : alertStore
          .getState()
          .alerts.filter((item) => !incomingIds.has(item.id) && Date.parse(item.occurredAt) > newestIncoming);

  alertStore.setState({
    ...derive(sortAndCap([...items, ...arrivedMeanwhile])),
    status: 'ready',
    error: null,
  });
}

// Inserts or updates one alert. Returns true when the alert was not known before,
// so the caller can decide whether to show a toast.
export function upsertAlert(alert: GeofenceAlert): boolean {
  const current = alertStore.getState();
  const index = current.alerts.findIndex((item) => item.id === alert.id);
  const next = [...current.alerts];
  const isNew = index === -1;

  if (isNew) {
    next.push(alert);
  } else {
    next[index] = alert;
  }

  alertStore.setState({
    ...derive(sortAndCap(next)),
    unseen: isNew && alert.status === 'active' ? current.unseen + 1 : current.unseen,
  });
  return isNew;
}

export function markAlertsSeen(): void {
  if (alertStore.getState().unseen !== 0) {
    alertStore.setState({ unseen: 0 });
  }
}

export function setAlertPending(id: string, pending: boolean): void {
  const ids = alertStore.getState().pendingIds.filter((item) => item !== id);
  alertStore.setState({ pendingIds: pending ? [...ids, id] : ids });
}
