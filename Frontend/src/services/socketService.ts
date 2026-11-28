import { io } from 'socket.io-client';
import type { Socket } from 'socket.io-client';
import { SOCKET_EVENTS } from '../config/constants';
import type { ConnectionStatus } from '../types/telemetry';
import type { ClientToServerEvents, ServerToClientEvents } from '../types/socket';
import type { RealtimeHandlers } from './realtimeHandlers';

export interface SocketCallbacks {
  onStatus: (status: ConnectionStatus) => void;
  onTelemetryFrame: (payload: unknown) => void;
  onSubscribeFailed: (reason: string) => void;
  handlers: RealtimeHandlers;
}

const SUBSCRIBE_TIMEOUT_MS = 5000;

// One Socket.io connection carries telemetry AND alert events.
// Returns a function that removes every listener and closes the socket.
export function connectSocket(url: string, callbacks: SocketCallbacks): () => void {
  const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io(url, {
    transports: ['websocket'],
    withCredentials: true,
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
  });

  // Tell the server what we want, and wait for its acknowledgement.
  async function subscribe(): Promise<void> {
    try {
      const ack = await socket
        .timeout(SUBSCRIBE_TIMEOUT_MS)
        .emitWithAck(SOCKET_EVENTS.SUBSCRIBE, { channels: ['telemetry', 'alerts', 'geofences'] });
      if (!ack.ok) {
        callbacks.onSubscribeFailed(ack.error ?? 'The server rejected the subscription.');
      }
    } catch {
      callbacks.onSubscribeFailed('The server did not acknowledge the subscription.');
    }
  }

  socket.on('connect', () => {
    callbacks.onStatus('connected');
    void subscribe(); // runs again after every automatic reconnect
  });
  socket.on('disconnect', () => callbacks.onStatus('disconnected'));
  socket.on('connect_error', () => callbacks.onStatus('error'));
  socket.io.on('reconnect_attempt', () => callbacks.onStatus('connecting'));

  socket.on(SOCKET_EVENTS.TELEMETRY_FRAME, callbacks.onTelemetryFrame);
  socket.on(SOCKET_EVENTS.GEOFENCE_ALERT, callbacks.handlers.onAlert);
  socket.on(SOCKET_EVENTS.GEOFENCE_ALERT_UPDATED, callbacks.handlers.onAlertUpdated);
  socket.on(SOCKET_EVENTS.GEOFENCE_CHANGED, callbacks.handlers.onGeofenceChanged);

  return () => {
    socket.removeAllListeners();
    socket.io.removeAllListeners();
    socket.disconnect();
  };
}
