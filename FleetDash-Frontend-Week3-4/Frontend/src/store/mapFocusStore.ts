import { createStore } from './createStore';

export interface MapFocus {
  lat: number;
  lng: number;
  vehicleId: number | null; // vehicle to highlight, if any
  spanDeg: number; // how much latitude should be visible after the move
  seq: number; // changes on every request so the same place can be requested twice
}

let seq = 0;

// "Show this place on the map" requests from other screens (e.g. the alerts table).
export const mapFocusStore = createStore<{ focus: MapFocus | null }>({ focus: null });

const DEFAULT_FOCUS_SPAN_DEG = 0.02;

export function requestMapFocus(
  lat: number,
  lng: number,
  vehicleId: number | null = null,
  spanDeg: number = DEFAULT_FOCUS_SPAN_DEG,
): void {
  seq += 1;
  mapFocusStore.setState({ focus: { lat, lng, vehicleId, spanDeg, seq } });
}

// The map calls this once it has moved the camera.
export function clearMapFocus(): void {
  if (mapFocusStore.getState().focus !== null) {
    mapFocusStore.setState({ focus: null });
  }
}
