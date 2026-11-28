import { useEffect, useState } from 'react';
import { telemetryStore } from '../store/telemetryStore';
import { pushToast } from '../store/toastStore';
import { storeHandlers } from '../services/realtimeHandlers';
import { connectSocket } from '../services/socketService';
import type { ConnectionStatus } from '../types/telemetry';

// Connects to the backend. Only the connection STATUS is React state.
// Incoming frames go straight into telemetryStore (no re-render per message);
// alert and geofence events go into their stores through storeHandlers.
export function useTelemetrySocket(url: string, enabled: boolean): ConnectionStatus {
  const [status, setStatus] = useState<ConnectionStatus>('connecting');

  useEffect(() => {
    if (!enabled) return;

    telemetryStore.reset();

    return connectSocket(url, {
      onStatus: setStatus,
      onTelemetryFrame: (payload: unknown) => {
        if (payload instanceof ArrayBuffer) {
          telemetryStore.applyFrame(payload);
        } else {
          telemetryStore.droppedFrames += 1;
        }
      },
      onSubscribeFailed: (reason) =>
        pushToast({ tone: 'error', title: 'Live updates unavailable', message: reason }),
      handlers: storeHandlers,
    });
  }, [url, enabled]);

  return status;
}
