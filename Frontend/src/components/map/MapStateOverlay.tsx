import { Loader2, WifiOff } from 'lucide-react';
import { useTick } from '../../hooks/useTick';
import { connectionStore } from '../../store/connectionStore';
import { useStore } from '../../store/createStore';
import { telemetryStore } from '../../store/telemetryStore';

// Loading / empty / error / disconnected states for the map.
export function MapStateOverlay() {
  useTick(1000); // telemetryStore.count is not React state, so poll it gently
  const status = useStore(connectionStore, (state) => state.status);
  const hasData = telemetryStore.count > 0;
  const offline = status === 'disconnected' || status === 'error';

  if (hasData) {
    return offline ? (
      <div className="map-banner" role="status">
        <WifiOff size={14} aria-hidden="true" /> Live updates paused. Showing last known positions.
      </div>
    ) : null;
  }

  if (status === 'error') {
    return (
      <div className="map-state map-state--error" role="alert">
        <WifiOff size={28} aria-hidden="true" />
        <strong>Cannot reach the telemetry server</strong>
        <span>Retrying automatically…</span>
      </div>
    );
  }
  if (status === 'disconnected') {
    return (
      <div className="map-state map-state--error" role="alert">
        <WifiOff size={28} aria-hidden="true" />
        <strong>Disconnected</strong>
        <span>Waiting to reconnect…</span>
      </div>
    );
  }
  if (status === 'connected') {
    return (
      <div className="map-state" role="status">
        <strong>No vehicles reporting yet</strong>
        <span>Positions will appear here as soon as the first frame arrives.</span>
      </div>
    );
  }
  return (
    <div className="map-state" role="status">
      <Loader2 size={28} className="map-spin" aria-hidden="true" />
      <strong>Waiting for telemetry…</strong>
    </div>
  );
}
