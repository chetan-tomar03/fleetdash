import { useState } from 'react';
import { MapControls } from './map/MapControls';
import { MapStateOverlay } from './map/MapStateOverlay';
import { MapStatsOverlay } from './map/MapStatsOverlay';
import { MapZoneLegend } from './map/MapZoneLegend';
import { VehicleInfoCard } from './map/VehicleInfoCard';
import { useMapCanvas } from '../hooks/useMapCanvas';
import type { GeofenceShape, LatLng } from '../types/geofence';
import '../styles/map.css';

interface MapAreaProps {
  scrollZoom?: boolean; // mouse wheel zooms without Ctrl/Cmd (use on full-page maps)
  draft?: GeofenceShape | null; // zone being drawn by an admin
  highlightGeofenceId?: string | null;
  onPickPoint?: (point: LatLng) => void; // when set, clicks pick points instead of selecting vehicles
}

export function MapArea({
  scrollZoom = false,
  draft = null,
  highlightGeofenceId = null,
  onPickPoint,
}: MapAreaProps) {
  const [showGeofences, setShowGeofences] = useState(true);
  const [selectedVehicleId, setSelectedVehicleId] = useState<number | null>(null);

  const { containerRef, canvasRef, controls } = useMapCanvas({
    showGeofences,
    highlightGeofenceId,
    draft,
    selectedVehicleId,
    scrollZoom,
    onPickPoint,
    onSelectVehicle: setSelectedVehicleId,
  });

  return (
    <main className="map-area" ref={containerRef}>
      <canvas
        ref={canvasRef}
        className={`map-canvas${onPickPoint ? ' is-picking' : ''}`}
        tabIndex={0}
        role="img"
        aria-label="Live fleet map. Drag to pan. Use plus and minus keys to zoom, zero to fit all vehicles."
      />
      <MapStateOverlay />
      <MapStatsOverlay />
      <MapControls
        controls={controls}
        showGeofences={showGeofences}
        onToggleGeofences={() => setShowGeofences((value) => !value)}
      />
      {showGeofences && <MapZoneLegend />}
      {selectedVehicleId !== null && (
        <VehicleInfoCard vehicleId={selectedVehicleId} onClose={() => setSelectedVehicleId(null)} />
      )}
    </main>
  );
}
