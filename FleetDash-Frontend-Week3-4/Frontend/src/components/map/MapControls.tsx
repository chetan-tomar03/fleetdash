import { Layers, LocateFixed, Minus, Plus } from 'lucide-react';
import type { MapCanvasControls } from '../../hooks/useMapCanvas';

interface MapControlsProps {
  controls: MapCanvasControls;
  showGeofences: boolean;
  onToggleGeofences: () => void;
}

// stopPropagation: clicking a control must not enlarge the dashboard card around the map.
export function MapControls({ controls, showGeofences, onToggleGeofences }: MapControlsProps) {
  return (
    <div className="map-controls" onClick={(event) => event.stopPropagation()}>
      <button type="button" className="map-btn" onClick={controls.zoomIn} aria-label="Zoom in" title="Zoom in">
        <Plus size={16} aria-hidden="true" />
      </button>
      <button type="button" className="map-btn" onClick={controls.zoomOut} aria-label="Zoom out" title="Zoom out">
        <Minus size={16} aria-hidden="true" />
      </button>
      <button type="button" className="map-btn" onClick={controls.fit} aria-label="Fit all vehicles" title="Fit all vehicles">
        <LocateFixed size={16} aria-hidden="true" />
      </button>
      <button
        type="button"
        className={`map-btn${showGeofences ? ' is-on' : ''}`}
        onClick={onToggleGeofences}
        aria-pressed={showGeofences}
        aria-label="Show geofences"
        title={showGeofences ? 'Hide geofences' : 'Show geofences'}
      >
        <Layers size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
