import { AlertsPanel } from '../components/alerts/AlertsPanel';
import { MapArea } from '../components/MapArea';
import { PageHeader } from '../components/layout/PageHeader';

export function LiveTrackingPage() {
  return (
    <div className="fd-page fd-page--fill">
      <PageHeader
        title="Live Tracking"
        subtitle="Vehicles, geofence zones and breaches in real time. Drag to pan, Ctrl + scroll or the buttons to zoom."
      />
      <div className="fd-live">
        <div className="fd-map-frame">
          <MapArea scrollZoom />
        </div>
        <AlertsPanel />
      </div>
    </div>
  );
}
