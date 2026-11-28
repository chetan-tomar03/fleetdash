import { useTelemetryStats } from '../../hooks/useTelemetryStats';

// Lives in its own component so the once-per-second refresh re-renders only this box,
// never the canvas around it.
export function MapStatsOverlay() {
  const stats = useTelemetryStats(1000);

  return (
    <dl className="stats-overlay" aria-label="Live telemetry statistics">
      <div>
        <dt>Vehicles tracked</dt>
        <dd>{stats.vehicles.toLocaleString()}</dd>
      </div>
      <div>
        <dt>Frames / sec</dt>
        <dd>{stats.framesPerSec}</dd>
      </div>
      <div>
        <dt>Records / sec</dt>
        <dd>{stats.recordsPerSec.toLocaleString()}</dd>
      </div>
      <div>
        <dt>Dropped frames</dt>
        <dd>{stats.droppedFrames}</dd>
      </div>
      <div>
        <dt>App renders</dt>
        <dd>{stats.appRenders}</dd>
      </div>
      <div>
        <dt>Canvas FPS</dt>
        <dd>
          {stats.canvasFps} · {stats.drawMs} ms
        </dd>
      </div>
      <div>
        <dt>In view</dt>
        <dd>{stats.visibleVehicles.toLocaleString()}</dd>
      </div>
    </dl>
  );
}
