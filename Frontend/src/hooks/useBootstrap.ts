import { useEffect, useRef } from 'react';
import { loadAlerts } from '../services/alertService';
import { loadGeofences } from '../services/geofenceService';
import { loadSession } from '../services/sessionService';
import type { ConnectionStatus } from '../types/telemetry';

// Loads everything the app needs over REST, once at start-up.
// After a socket RECONNECT it reloads alerts and geofences, because Socket.io
// does not replay events that were missed while the connection was down.
export function useBootstrap(status: ConnectionStatus): void {
  useEffect(() => {
    void loadSession();
    void loadGeofences();
    void loadAlerts();
  }, []);

  const hasConnectedBefore = useRef(false);
  useEffect(() => {
    if (status !== 'connected') return;
    if (hasConnectedBefore.current) {
      void loadAlerts();
      void loadGeofences();
    }
    hasConnectedBefore.current = true;
  }, [status]);
}
