import type { AlertSeverity } from '../types/alert';
import type { Geofence, GeofenceInput, GeofenceRule, GeofenceShape, LatLng } from '../types/geofence';

export const MIN_RADIUS_METERS = 50;
export const MAX_RADIUS_METERS = 100_000;
export const MAX_VERTICES = 100;
const MAX_NAME_LENGTH = 60;

function validLatLng(point: LatLng): boolean {
  return (
    Number.isFinite(point.lat) &&
    Number.isFinite(point.lng) &&
    Math.abs(point.lat) <= 90 &&
    Math.abs(point.lng) <= 180
  );
}

// Returns field errors keyed by field path. An empty object means the input is valid.
// The backend must apply the SAME rules and return the SAME keys (BACKEND_INTEGRATION.md).
export function validateGeofenceInput(input: GeofenceInput): Record<string, string> {
  const errors: Record<string, string> = {};
  const name = input.name.trim();

  if (name.length === 0) errors.name = 'Enter a name.';
  else if (name.length > MAX_NAME_LENGTH) errors.name = `Use at most ${MAX_NAME_LENGTH} characters.`;

  const shape = input.shape;
  if (shape.kind === 'circle') {
    if (!validLatLng(shape.center)) errors['shape.center'] = 'Enter a valid latitude and longitude.';
    if (
      !Number.isFinite(shape.radiusMeters) ||
      shape.radiusMeters < MIN_RADIUS_METERS ||
      shape.radiusMeters > MAX_RADIUS_METERS
    ) {
      errors['shape.radiusMeters'] = `Radius must be between ${MIN_RADIUS_METERS} and ${MAX_RADIUS_METERS} meters.`;
    }
  } else if (shape.vertices.length < 3) {
    errors['shape.vertices'] = 'A polygon needs at least 3 points. Click the map to add them.';
  } else if (shape.vertices.length > MAX_VERTICES || !shape.vertices.every(validLatLng)) {
    errors['shape.vertices'] = `Use up to ${MAX_VERTICES} valid points.`;
  }
  return errors;
}

// ---- form state used by the admin geofence editor ----
export interface GeofenceFormState {
  name: string;
  rule: GeofenceRule;
  severity: AlertSeverity;
  enabled: boolean;
  kind: GeofenceShape['kind'];
  centerLat: string; // text, so half-typed numbers do not break the inputs
  centerLng: string;
  radius: string;
  vertices: LatLng[];
}

export function emptyForm(center: LatLng): GeofenceFormState {
  return {
    name: '',
    rule: 'stay-inside',
    severity: 'warning',
    enabled: true,
    kind: 'circle',
    centerLat: center.lat.toFixed(5),
    centerLng: center.lng.toFixed(5),
    radius: '1000',
    vertices: [],
  };
}

export function formFromGeofence(input: GeofenceInput, fallbackCenter: LatLng): GeofenceFormState {
  const base = emptyForm(fallbackCenter);
  const shape = input.shape;
  return {
    ...base,
    name: input.name,
    rule: input.rule,
    severity: input.severity,
    enabled: input.enabled,
    kind: shape.kind,
    ...(shape.kind === 'circle'
      ? {
          centerLat: shape.center.lat.toFixed(5),
          centerLng: shape.center.lng.toFixed(5),
          radius: String(Math.round(shape.radiusMeters)),
        }
      : { vertices: shape.vertices }),
  };
}

// Shape for the live preview on the map. Polygons with fewer than 3 points are
// returned too, so the first clicks are visible while drawing.
export function shapeFromForm(form: GeofenceFormState): GeofenceShape | null {
  if (form.kind === 'polygon') {
    return { kind: 'polygon', vertices: form.vertices };
  }
  const lat = Number(form.centerLat);
  const lng = Number(form.centerLng);
  const radius = Number(form.radius);
  if (form.centerLat.trim() === '' || form.centerLng.trim() === '') return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !Number.isFinite(radius) || radius <= 0) return null;
  return { kind: 'circle', center: { lat, lng }, radiusMeters: radius };
}

// Builds the request body. Invalid numbers become NaN so validateGeofenceInput reports them.
export function inputFromForm(form: GeofenceFormState): GeofenceInput {
  const shape: GeofenceShape =
    form.kind === 'circle'
      ? {
          kind: 'circle',
          center: {
            lat: form.centerLat.trim() === '' ? NaN : Number(form.centerLat),
            lng: form.centerLng.trim() === '' ? NaN : Number(form.centerLng),
          },
          radiusMeters: form.radius.trim() === '' ? NaN : Number(form.radius),
        }
      : { kind: 'polygon', vertices: form.vertices };

  return {
    name: form.name.trim(),
    rule: form.rule,
    severity: form.severity,
    enabled: form.enabled,
    shape,
  };
}

// Request body for updating an existing zone (drops id and timestamps).
export function inputFromGeofence(zone: Geofence): GeofenceInput {
  return { name: zone.name, rule: zone.rule, severity: zone.severity, shape: zone.shape, enabled: zone.enabled };
}
