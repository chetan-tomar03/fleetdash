import { WifiOff } from 'lucide-react';
import { connectionStore } from '../store/connectionStore';
import { useStore } from '../store/createStore';

// Shown under the top bar whenever live updates are not flowing.
export function ConnectionBanner() {
  const status = useStore(connectionStore, (state) => state.status);
  if (status !== 'disconnected' && status !== 'error') return null;

  return (
    <div className="fd-banner" role="status">
      <WifiOff size={16} aria-hidden="true" />
      {status === 'error'
        ? 'Cannot reach the server. Vehicle positions and alerts are paused. Retrying automatically…'
        : 'Connection lost. Vehicle positions and alerts are paused. Reconnecting…'}
    </div>
  );
}
