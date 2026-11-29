import { useEffect, useRef } from 'react';
import { loadAlerts } from '../services/alertService';
import { loadGeofences } from '../services/geofenceService';
import { loadSession } from '../services/sessionService';
import { useStore } from '../store/createStore';
import { sessionStore } from '../store/sessionStore';
import type { ConnectionStatus } from '../types/telemetry';

// Loads session on start-up, then loads geofences and alerts once authenticated.
// After a socket RECONNECT it reloads alerts and geofences, because Socket.io
// does not replay events that were missed while the connection was down.
export function useBootstrap(status: ConnectionStatus): void {
  const userId = useStore(sessionStore, (state) => state.user?.id ?? null);

  useEffect(() => {
    void loadSession();
  }, []);

  useEffect(() => {
    if (!userId) return;
    void loadGeofences();
    void loadAlerts();
  }, [userId]);

  const hasConnectedBefore = useRef(false);
  useEffect(() => {
    if (status !== 'connected') return;
    if (hasConnectedBefore.current && userId) {
      void loadAlerts();
      void loadGeofences();
    }
    hasConnectedBefore.current = true;
  }, [status, userId]);
}
