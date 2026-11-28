import type { GeofenceAlert } from '../types/alert';
import type { AlertListQuery, ListResponse, SessionUser } from '../types/api';
import type { DashboardSummary } from '../types/dashboard';
import type { Geofence, GeofenceInput } from '../types/geofence';

// Everything the UI needs from the REST backend. There are two implementations:
// httpApi (real backend) and mockApi (in-memory, development only).
// Components never import either one directly; they go through getApi().
export interface FleetApi {
  getCurrentUser(): Promise<SessionUser>;
  getDashboardSummary(): Promise<DashboardSummary>;

  listGeofences(): Promise<Geofence[]>;
  createGeofence(input: GeofenceInput): Promise<Geofence>;
  updateGeofence(id: string, input: GeofenceInput): Promise<Geofence>;
  deleteGeofence(id: string): Promise<void>;

  listAlerts(query?: AlertListQuery): Promise<ListResponse<GeofenceAlert>>;
  acknowledgeAlert(id: string): Promise<GeofenceAlert>;
  resolveAlert(id: string): Promise<GeofenceAlert>; // admin only
}
