import type { RealtimeHandlers } from '../services/realtimeHandlers';
import { startMockAlertEngine } from './mockAlertEngine';
import { mockServer } from './mockServer';

// Mock replacement for the Socket.io alert/geofence events.
// Returns a function that stops everything.
export function startMockRealtime(handlers: RealtimeHandlers): () => void {
  const unsubscribe = mockServer.subscribe(handlers);
  const stopEngine = startMockAlertEngine();
  return () => {
    stopEngine();
    unsubscribe();
  };
}
