// Event names shared with the backend (see src/types/socket.ts for payloads).
export const SOCKET_EVENTS = {
  TELEMETRY_FRAME: 'telemetry:frame', // binary ArrayBuffer
  GEOFENCE_ALERT: 'geofence:alert', // new breach (JSON)
  GEOFENCE_ALERT_UPDATED: 'geofence:alert:updated', // status change (JSON)
  GEOFENCE_CHANGED: 'geofence:changed', // zone created / edited / deleted (JSON)
  SUBSCRIBE: 'subscribe', // client -> server, with acknowledgement
} as const;

// Binary frame layout (see BACKEND_INTEGRATION.md):
// repeating 16-byte records: [uint32 id][float32 lat][float32 lng][float32 speed km/h]
export const FRAME_FIELDS_PER_RECORD = 4;
export const FRAME_BYTES_PER_RECORD = 16;

// Vehicle list (Vehicles page).
export const MAX_LIST_ROWS = 100;
export const MOVING_SPEED_THRESHOLD = 2; // km/h; at or below this a vehicle counts as idle

// Alerts.
export const MAX_ALERTS_IN_MEMORY = 500;
export const ALERT_PAGE_SIZE = 25;
export const ALERT_TOAST_MS = 7000;

// Map defaults, used until the first telemetry frame arrives (Bengaluru).
export const MAP_FALLBACK_CENTER = { lat: 12.975, lng: 77.625 } as const;
export const MAP_FALLBACK_SPAN_DEG = 0.4;
export const MAP_MIN_SPAN_DEG = 0.002; // closest zoom (~200 m across)
export const MAP_MAX_SPAN_DEG = 20; // furthest zoom
