export function MapZoneLegend() {
  return (
    <ul className="map-zone-legend" aria-label="Geofence legend">
      <li>
        <span className="map-swatch map-swatch--inside" /> Stay-inside zone
      </li>
      <li>
        <span className="map-swatch map-swatch--outside" /> Restricted zone
      </li>
      <li>
        <span className="map-swatch map-swatch--breach" /> Breach
      </li>
    </ul>
  );
}
