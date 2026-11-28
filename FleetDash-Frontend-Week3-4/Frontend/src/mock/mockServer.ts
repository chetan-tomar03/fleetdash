import { breachTypeFor } from '../lib/geo';
import type { AlertAction, GeofenceAlert } from '../types/alert';
import type { Geofence, GeofenceChange, GeofenceInput } from '../types/geofence';
import type { RealtimeHandlers } from '../services/realtimeHandlers';
import { createMockGeofences } from './mockGeofences';
import { mockVehicle } from './mockVehicles';

const MINUTE = 60_000;

// An in-memory stand-in for the backend: it owns the "database" and pushes
// realtime events to subscribers, exactly like the real socket server would.
class MockServer {
  geofences: Geofence[] = createMockGeofences();
  alerts: GeofenceAlert[] = [];
  private listeners = new Set<RealtimeHandlers>();
  private nextId = 1;

  constructor() {
    this.seedHistory();
  }

  subscribe(handlers: RealtimeHandlers): () => void {
    this.listeners.add(handlers);
    return () => {
      this.listeners.delete(handlers);
    };
  }

  // ---- geofences ----
  createGeofence(input: GeofenceInput): Geofence {
    const now = new Date().toISOString();
    const geofence: Geofence = { ...input, id: `gf-${this.nextId++}`, createdAt: now, updatedAt: now };
    this.geofences = [...this.geofences, geofence];
    this.emitGeofenceChange({ action: 'created', geofence });
    return geofence;
  }

  updateGeofence(id: string, input: GeofenceInput): Geofence | null {
    const existing = this.geofences.find((item) => item.id === id);
    if (!existing) return null;
    const geofence: Geofence = { ...existing, ...input, updatedAt: new Date().toISOString() };
    this.geofences = this.geofences.map((item) => (item.id === id ? geofence : item));
    this.emitGeofenceChange({ action: 'updated', geofence });
    return geofence;
  }

  deleteGeofence(id: string): boolean {
    if (!this.geofences.some((item) => item.id === id)) return false;
    this.geofences = this.geofences.filter((item) => item.id !== id);
    this.emitGeofenceChange({ action: 'deleted', id });
    return true;
  }

  // ---- alerts ----
  raiseAlert(geofence: Geofence, vehicleId: number, lat: number, lng: number, speedKmh: number): GeofenceAlert {
    const alert = this.buildAlert(geofence, vehicleId, lat, lng, speedKmh, new Date().toISOString());
    this.alerts = [alert, ...this.alerts];
    this.listeners.forEach((listener) => listener.onAlert(alert));
    return alert;
  }

  transition(id: string, action: AlertAction, actor: string): GeofenceAlert | null {
    const existing = this.alerts.find((item) => item.id === id);
    if (!existing) return null;
    const now = new Date().toISOString();
    const updated: GeofenceAlert =
      action === 'acknowledge'
        ? { ...existing, status: 'acknowledged', acknowledgedAt: now, acknowledgedBy: actor }
        : {
            ...existing,
            status: 'resolved',
            acknowledgedAt: existing.acknowledgedAt ?? now,
            acknowledgedBy: existing.acknowledgedBy ?? actor,
            resolvedAt: now,
            resolvedBy: actor,
          };
    this.alerts = this.alerts.map((item) => (item.id === id ? updated : item));
    this.listeners.forEach((listener) => listener.onAlertUpdated(updated));
    return updated;
  }

  private emitGeofenceChange(change: GeofenceChange): void {
    this.listeners.forEach((listener) => listener.onGeofenceChanged(change));
  }

  private buildAlert(
    geofence: Geofence,
    vehicleId: number,
    lat: number,
    lng: number,
    speedKmh: number,
    occurredAt: string,
  ): GeofenceAlert {
    return {
      id: `al-${this.nextId++}`,
      geofenceId: geofence.id,
      zoneName: geofence.name,
      breachType: breachTypeFor(geofence.rule),
      severity: geofence.severity,
      status: 'active',
      vehicle: mockVehicle(vehicleId),
      lat,
      lng,
      speedKmh: Math.round(speedKmh),
      occurredAt,
      acknowledgedAt: null,
      acknowledgedBy: null,
      resolvedAt: null,
      resolvedBy: null,
    };
  }

  // A few past alerts so the alerts screen is not empty on first load.
  private seedHistory(): void {
    const [operating, electronic, hebbal, depot] = this.geofences;
    const zones = [operating, electronic, hebbal, depot, electronic, hebbal, operating, depot];
    const agesInMinutes = [3, 11, 26, 47, 95, 180, 320, 700];
    const statuses: GeofenceAlert['status'][] = [
      'active', 'active', 'acknowledged', 'acknowledged', 'resolved', 'resolved', 'resolved', 'resolved',
    ];
    const baseLat = 12.9;
    const baseLng = 77.6;

    this.alerts = zones.map((zone, index) => {
      const alert = this.buildAlert(
        zone,
        3 + index * 4,
        baseLat + index * 0.02,
        baseLng + index * 0.015,
        index % 3 === 0 ? 0 : 35 + index * 4,
        new Date(Date.now() - agesInMinutes[index] * MINUTE).toISOString(),
      );
      const status = statuses[index];
      const ackAt = new Date(Date.parse(alert.occurredAt) + 2 * MINUTE).toISOString();
      const resolvedAt = new Date(Date.parse(alert.occurredAt) + 9 * MINUTE).toISOString();
      return {
        ...alert,
        status,
        acknowledgedAt: status === 'active' ? null : ackAt,
        acknowledgedBy: status === 'active' ? null : 'Arjun Kumar R.',
        resolvedAt: status === 'resolved' ? resolvedAt : null,
        resolvedBy: status === 'resolved' ? 'Arjun Kumar R.' : null,
      };
    });
  }
}

export const mockServer = new MockServer();
