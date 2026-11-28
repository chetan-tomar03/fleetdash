// Shared contract: breach alerts. The backend must send/accept exactly these shapes.

export type AlertSeverity = 'warning' | 'critical';

// active        = new, nobody has looked at it yet
// acknowledged  = somebody is handling it
// resolved      = closed (by an admin, or automatically by the backend)
export type AlertStatus = 'active' | 'acknowledged' | 'resolved';

// exit  = vehicle LEFT a "stay-inside" zone
// entry = vehicle ENTERED a "stay-outside" zone
export type BreachType = 'exit' | 'entry';

// Snapshot of the vehicle at the time of the breach (history never changes).
export interface AlertVehicle {
  id: number;
  name: string; // e.g. "Truck-1042"
  plate: string;
  driver: string | null;
}

export interface GeofenceAlert {
  id: string;
  geofenceId: string;
  zoneName: string;
  breachType: BreachType;
  severity: AlertSeverity;
  status: AlertStatus;
  vehicle: AlertVehicle;
  lat: number; // where the breach happened
  lng: number;
  speedKmh: number;
  occurredAt: string; // ISO 8601, UTC
  acknowledgedAt: string | null;
  acknowledgedBy: string | null;
  resolvedAt: string | null;
  resolvedBy: string | null; // user name, or "system" for auto-resolve
}

export type AlertAction = 'acknowledge' | 'resolve';

// UI filter state for the alerts table.
export interface AlertFilters {
  status: AlertStatus | 'all';
  severity: AlertSeverity | 'all';
  query: string;
}
