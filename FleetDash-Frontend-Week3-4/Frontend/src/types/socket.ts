// Shared contract: Socket.io events. The backend should type its server with
// the same two interfaces: new Server<ClientToServerEvents, ServerToClientEvents>().
import type { GeofenceAlert } from './alert';
import type { GeofenceChange } from './geofence';

export type SocketChannel = 'telemetry' | 'alerts' | 'geofences';

export interface SubscribeRequest {
  channels: SocketChannel[];
}

export interface SubscribeAck {
  ok: boolean;
  serverTime: string; // ISO 8601, lets the UI detect clock drift
  error?: string;
}

export interface ServerToClientEvents {
  // Binary ArrayBuffer, see BACKEND_INTEGRATION.md section "Binary frame".
  'telemetry:frame': (frame: ArrayBuffer) => void;
  // A NEW breach happened.
  'geofence:alert': (alert: GeofenceAlert) => void;
  // An existing alert changed status (acknowledged / resolved by anyone).
  'geofence:alert:updated': (alert: GeofenceAlert) => void;
  // A zone was created, edited or deleted by an admin.
  'geofence:changed': (change: GeofenceChange) => void;
}

export interface ClientToServerEvents {
  // Sent after every (re)connect. The server MUST call the ack callback.
  subscribe: (request: SubscribeRequest, ack: (response: SubscribeAck) => void) => void;
}
