// Shared contract: geofence zones.
import type { AlertSeverity } from './alert';

export interface LatLng {
  lat: number;
  lng: number;
}

// stay-inside  = breach when a vehicle LEAVES the zone (e.g. operating area)
// stay-outside = breach when a vehicle ENTERS the zone (e.g. restricted area)
export type GeofenceRule = 'stay-inside' | 'stay-outside';

export interface CircleShape {
  kind: 'circle';
  center: LatLng;
  radiusMeters: number;
}

export interface PolygonShape {
  kind: 'polygon';
  vertices: LatLng[]; // at least 3, NOT closed (last point != first point)
}

export type GeofenceShape = CircleShape | PolygonShape;

export interface Geofence {
  id: string;
  name: string;
  rule: GeofenceRule;
  severity: AlertSeverity; // severity given to alerts created by this zone
  shape: GeofenceShape;
  enabled: boolean;
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
}

// Body of POST /geofences and PUT /geofences/:id
export type GeofenceInput = Omit<Geofence, 'id' | 'createdAt' | 'updatedAt'>;

// Pushed over the socket when another admin changes a zone.
export type GeofenceChange =
  | { action: 'created' | 'updated'; geofence: Geofence }
  | { action: 'deleted'; id: string };
