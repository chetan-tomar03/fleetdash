import { isInsideShape, isViolatingRule } from '../lib/geo';
import { mockServer } from './mockServer';
import { telemetryStore } from '../store/telemetryStore';

const CHECK_INTERVAL_MS = 500;
const MONITORED_VEHICLES = 40; // only vehicle ids 1..40 are checked, to keep the demo readable
const MIN_GAP_BETWEEN_ALERTS_MS = 6000;

// Stands in for the backend's geofence engine: watches telemetry, and when a
// monitored vehicle crosses into a violation it raises an alert through mockServer.
// The REAL backend does this work on the server; the frontend never detects breaches itself.
export function startMockAlertEngine(): () => void {
  const lastState = new Map<string, boolean>(); // "zoneId|vehicleId" -> was violating
  let lastRaisedAt = 0;

  function hasUnresolvedAlert(geofenceId: string, vehicleId: number): boolean {
    return mockServer.alerts.some(
      (alert) =>
        alert.geofenceId === geofenceId && alert.vehicle.id === vehicleId && alert.status !== 'resolved',
    );
  }

  function check(): void {
    const geofences = mockServer.geofences.filter((zone) => zone.enabled);
    const knownKeys = new Set<string>();

    for (let slot = 0; slot < telemetryStore.count; slot++) {
      const vehicleId = telemetryStore.ids[slot];
      if (vehicleId > MONITORED_VEHICLES) continue;
      const lat = telemetryStore.lats[slot];
      const lng = telemetryStore.lngs[slot];

      for (const zone of geofences) {
        const key = `${zone.id}|${vehicleId}`;
        knownKeys.add(key);
        const violating = isViolatingRule(zone.rule, isInsideShape(lat, lng, zone.shape));
        const wasViolating = lastState.get(key);
        lastState.set(key, violating);

        // First sighting only records the starting state, it never raises an alert.
        if (wasViolating !== false || !violating) continue;
        const now = Date.now();
        if (now - lastRaisedAt < MIN_GAP_BETWEEN_ALERTS_MS) continue;
        if (hasUnresolvedAlert(zone.id, vehicleId)) continue;

        lastRaisedAt = now;
        mockServer.raiseAlert(zone, vehicleId, lat, lng, telemetryStore.speeds[slot]);
      }
    }

    // Forget zones that were deleted or disabled, so re-enabling starts from a fresh baseline.
    for (const key of lastState.keys()) {
      if (!knownKeys.has(key)) lastState.delete(key);
    }
  }

  const timer = window.setInterval(check, CHECK_INTERVAL_MS);
  return () => window.clearInterval(timer);
}
