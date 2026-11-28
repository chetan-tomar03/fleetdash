import type { GeofenceAlert } from '../types/alert';
import type { ListResponse, SessionUser } from '../types/api';
import type { DashboardSummary } from '../types/dashboard';
import type { Geofence } from '../types/geofence';
import type { FleetApi } from './apiTypes';
import { request } from './httpClient';

// Real backend implementation. Endpoints are documented in BACKEND_INTEGRATION.md.
export const httpApi: FleetApi = {
  getCurrentUser: () => request<SessionUser>('GET', '/auth/me'),
  getDashboardSummary: () => request<DashboardSummary>('GET', '/dashboard/summary'),

  listGeofences: async () => (await request<ListResponse<Geofence>>('GET', '/geofences')).items,
  createGeofence: (input) => request<Geofence>('POST', '/geofences', { body: input }),
  updateGeofence: (id, input) =>
    request<Geofence>('PUT', `/geofences/${encodeURIComponent(id)}`, { body: input }),
  deleteGeofence: (id) => request<void>('DELETE', `/geofences/${encodeURIComponent(id)}`),

  listAlerts: (query) =>
    request<ListResponse<GeofenceAlert>>('GET', '/alerts', {
      query: { status: query?.status, severity: query?.severity, limit: query?.limit, cursor: query?.cursor },
    }),
  acknowledgeAlert: (id) =>
    request<GeofenceAlert>('POST', `/alerts/${encodeURIComponent(id)}/acknowledge`),
  resolveAlert: (id) => request<GeofenceAlert>('POST', `/alerts/${encodeURIComponent(id)}/resolve`),
};
