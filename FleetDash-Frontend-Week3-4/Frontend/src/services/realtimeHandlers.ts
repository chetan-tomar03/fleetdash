import { applyGeofenceChange } from '../store/geofenceStore';
import { upsertAlert } from '../store/alertStore';
import { pushToast } from '../store/toastStore';
import type { GeofenceAlert } from '../types/alert';
import type { GeofenceChange } from '../types/geofence';

// What the UI does with realtime events. The real socket AND the mock simulator
// both call these, so the alert flow is identical in both modes.
export interface RealtimeHandlers {
  onAlert: (alert: GeofenceAlert) => void;
  onAlertUpdated: (alert: GeofenceAlert) => void;
  onGeofenceChanged: (change: GeofenceChange) => void;
}

function describeBreach(alert: GeofenceAlert): string {
  const verb = alert.breachType === 'exit' ? 'left' : 'entered';
  return `${alert.vehicle.name} ${verb} ${alert.zoneName}`;
}

export const storeHandlers: RealtimeHandlers = {
  onAlert: (alert) => {
    const isNew = upsertAlert(alert);
    if (isNew && alert.status === 'active') {
      pushToast({
        tone: alert.severity === 'critical' ? 'error' : 'warning',
        title: alert.severity === 'critical' ? 'Critical geofence breach' : 'Geofence breach',
        message: describeBreach(alert),
        alertId: alert.id,
      });
    }
  },
  onAlertUpdated: (alert) => {
    upsertAlert(alert);
  },
  onGeofenceChanged: applyGeofenceChange,
};
