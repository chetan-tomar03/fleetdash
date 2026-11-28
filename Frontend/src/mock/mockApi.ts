import { validateGeofenceInput } from '../lib/geofenceForm';
import { ApiError } from '../services/ApiError';
import type { FleetApi } from '../services/apiTypes';
import type { AlertAction, GeofenceAlert } from '../types/alert';
import { MOCK_DASHBOARD_SUMMARY } from './mockDashboard';
import { mockServer } from './mockServer';
import { getMockUser } from './mockSession';

const MIN_LATENCY_MS = 200;
const LATENCY_JITTER_MS = 250;

// Pretends the network takes a moment, so loading states are visible in development.
function delay(): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, MIN_LATENCY_MS + Math.random() * LATENCY_JITTER_MS);
  });
}

function requireAdmin(): void {
  if (getMockUser().role !== 'admin') {
    throw new ApiError(403, 'FORBIDDEN', 'Only administrators can do this.');
  }
}

async function transition(id: string, action: AlertAction): Promise<GeofenceAlert> {
  await delay();
  if (action === 'resolve') requireAdmin();
  const updated = mockServer.transition(id, action, getMockUser().name);
  if (!updated) throw new ApiError(404, 'NOT_FOUND', 'Alert not found.');
  return updated;
}

// In-memory implementation of the REST API (same behavior the real backend must have).
export const mockApi: FleetApi = {
  getCurrentUser: async () => {
    await delay();
    return getMockUser();
  },

  getDashboardSummary: async () => {
    await delay();
    return MOCK_DASHBOARD_SUMMARY;
  },

  listGeofences: async () => {
    await delay();
    return [...mockServer.geofences];
  },

  createGeofence: async (input) => {
    await delay();
    requireAdmin();
    const fieldErrors = validateGeofenceInput(input);
    if (Object.keys(fieldErrors).length > 0) {
      throw new ApiError(422, 'VALIDATION_FAILED', 'Please fix the highlighted fields.', fieldErrors);
    }
    return mockServer.createGeofence(input);
  },

  updateGeofence: async (id, input) => {
    await delay();
    requireAdmin();
    const fieldErrors = validateGeofenceInput(input);
    if (Object.keys(fieldErrors).length > 0) {
      throw new ApiError(422, 'VALIDATION_FAILED', 'Please fix the highlighted fields.', fieldErrors);
    }
    const updated = mockServer.updateGeofence(id, input);
    if (!updated) throw new ApiError(404, 'NOT_FOUND', 'Geofence not found.');
    return updated;
  },

  deleteGeofence: async (id) => {
    await delay();
    requireAdmin();
    if (!mockServer.deleteGeofence(id)) throw new ApiError(404, 'NOT_FOUND', 'Geofence not found.');
  },

  listAlerts: async (query) => {
    await delay();
    const items = mockServer.alerts
      .filter((alert) => !query?.status || alert.status === query.status)
      .filter((alert) => !query?.severity || alert.severity === query.severity)
      .slice(0, query?.limit ?? 100);
    return { items, nextCursor: null };
  },

  acknowledgeAlert: (id) => transition(id, 'acknowledge'),
  resolveAlert: (id) => transition(id, 'resolve'),
};
