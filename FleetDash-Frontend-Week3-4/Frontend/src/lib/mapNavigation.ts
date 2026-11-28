import { navigate } from '../router/useRoute';
import { requestMapFocus } from '../store/mapFocusStore';
import { telemetryStore } from '../store/telemetryStore';
import type { GeofenceAlert } from '../types/alert';

// Opens Live Tracking centered on the alert's vehicle (live position if known).
export function locateAlertOnMap(alert: GeofenceAlert): void {
  const slot = telemetryStore.slotOf(alert.vehicle.id);
  const lat = slot === undefined ? alert.lat : telemetryStore.lats[slot];
  const lng = slot === undefined ? alert.lng : telemetryStore.lngs[slot];
  requestMapFocus(lat, lng, alert.vehicle.id);
  navigate('live-tracking');
}

export function locateVehicleOnMap(vehicleId: number, lat: number, lng: number): void {
  requestMapFocus(lat, lng, vehicleId);
  navigate('live-tracking');
}
