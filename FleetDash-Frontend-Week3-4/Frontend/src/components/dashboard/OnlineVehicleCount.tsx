import { useTick } from '../../hooks/useTick';
import { telemetryStore } from '../../store/telemetryStore';

// Live "N vehicles online" label. It refreshes itself, so the dashboard around it never re-renders.
export function OnlineVehicleCount() {
  useTick(2000);
  return (
    <span className="fd-online">
      <span className="fd-online__dot" />
      {telemetryStore.count.toLocaleString()} vehicles online
    </span>
  );
}
