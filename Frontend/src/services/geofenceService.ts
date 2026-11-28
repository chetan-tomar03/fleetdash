import { removeGeofence, replaceGeofences, setGeofencesError, setGeofencesLoading, upsertGeofence } from '../store/geofenceStore';
import type { Geofence, GeofenceInput } from '../types/geofence';
import { getApi } from './api';
import { getErrorMessage } from './ApiError';

export async function loadGeofences(): Promise<void> {
  setGeofencesLoading();
  try {
    const api = await getApi();
    replaceGeofences(await api.listGeofences());
  } catch (error) {
    setGeofencesError(getErrorMessage(error));
  }
}

// create (id === null) or update. Throws ApiError so the form can show field errors.
export async function saveGeofence(id: string | null, input: GeofenceInput): Promise<Geofence> {
  const api = await getApi();
  const saved = id === null ? await api.createGeofence(input) : await api.updateGeofence(id, input);
  upsertGeofence(saved);
  return saved;
}

export async function deleteGeofence(id: string): Promise<void> {
  const api = await getApi();
  await api.deleteGeofence(id);
  removeGeofence(id);
}
