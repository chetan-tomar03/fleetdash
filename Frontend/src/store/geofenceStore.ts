import type { LoadStatus } from '../types/api';
import type { Geofence, GeofenceChange } from '../types/geofence';
import { createStore } from './createStore';

export interface GeofenceState {
  items: readonly Geofence[];
  status: LoadStatus;
  error: string | null;
}

export const geofenceStore = createStore<GeofenceState>({
  items: [],
  status: 'idle',
  error: null,
});

export function setGeofencesLoading(): void {
  geofenceStore.setState({ status: 'loading', error: null });
}

export function setGeofencesError(message: string): void {
  geofenceStore.setState({ status: 'error', error: message });
}

export function replaceGeofences(items: readonly Geofence[]): void {
  geofenceStore.setState({ items: [...items], status: 'ready', error: null });
}

export function upsertGeofence(geofence: Geofence): void {
  const items = geofenceStore.getState().items;
  const exists = items.some((item) => item.id === geofence.id);
  geofenceStore.setState({
    items: exists
      ? items.map((item) => (item.id === geofence.id ? geofence : item))
      : [...items, geofence],
  });
}

export function removeGeofence(id: string): void {
  geofenceStore.setState({ items: geofenceStore.getState().items.filter((item) => item.id !== id) });
}

// Applies a "geofence:changed" socket event.
export function applyGeofenceChange(change: GeofenceChange): void {
  if (change.action === 'deleted') {
    removeGeofence(change.id);
  } else {
    upsertGeofence(change.geofence);
  }
}
