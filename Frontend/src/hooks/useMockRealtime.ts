import { useEffect } from 'react';
import { storeHandlers } from '../services/realtimeHandlers';

// Development fallback for alert and geofence events (the mock twin of the socket).
// The mock code is loaded on demand, so it never reaches a production build that
// runs with VITE_USE_MOCK=false.
export function useMockRealtime(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;
    let stop: (() => void) | null = null;

    void import('../mock/mockRealtime').then(({ startMockRealtime }) => {
      if (!cancelled) stop = startMockRealtime(storeHandlers);
    });

    return () => {
      cancelled = true;
      stop?.();
    };
  }, [enabled]);
}
