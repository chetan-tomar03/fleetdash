import type { BreachType } from '../types/alert';
import type { GeofenceRule, GeofenceShape, LatLng } from '../types/geofence';

export const METERS_PER_DEG_LAT = 111_320;

export function metersPerDegLng(lat: number): number {
  return METERS_PER_DEG_LAT * Math.cos((lat * Math.PI) / 180);
}

// Ray casting: counts how many polygon edges a horizontal ray crosses.
export function isInsidePolygon(lat: number, lng: number, vertices: readonly LatLng[]): boolean {
  let inside = false;
  for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
    const a = vertices[i];
    const b = vertices[j];
    const crosses =
      a.lat > lat !== b.lat > lat && lng < ((b.lng - a.lng) * (lat - a.lat)) / (b.lat - a.lat) + a.lng;
    if (crosses) inside = !inside;
  }
  return inside;
}

// Flat-earth distance check, accurate to well under 1% for zones smaller than ~50 km.
export function isInsideCircle(lat: number, lng: number, center: LatLng, radiusMeters: number): boolean {
  const dy = (lat - center.lat) * METERS_PER_DEG_LAT;
  const dx = (lng - center.lng) * metersPerDegLng(center.lat);
  return dx * dx + dy * dy <= radiusMeters * radiusMeters;
}

export function isInsideShape(lat: number, lng: number, shape: GeofenceShape): boolean {
  return shape.kind === 'circle'
    ? isInsideCircle(lat, lng, shape.center, shape.radiusMeters)
    : isInsidePolygon(lat, lng, shape.vertices);
}

// True when a vehicle at this position breaks the zone's rule.
export function isViolatingRule(rule: GeofenceRule, inside: boolean): boolean {
  return rule === 'stay-inside' ? !inside : inside;
}

export function breachTypeFor(rule: GeofenceRule): BreachType {
  return rule === 'stay-inside' ? 'exit' : 'entry';
}

export interface Bounds {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}

export function shapeBounds(shape: GeofenceShape): Bounds {
  if (shape.kind === 'circle') {
    const dLat = shape.radiusMeters / METERS_PER_DEG_LAT;
    const dLng = shape.radiusMeters / metersPerDegLng(shape.center.lat);
    return {
      minLat: shape.center.lat - dLat,
      maxLat: shape.center.lat + dLat,
      minLng: shape.center.lng - dLng,
      maxLng: shape.center.lng + dLng,
    };
  }
  const lats = shape.vertices.map((v) => v.lat);
  const lngs = shape.vertices.map((v) => v.lng);
  return {
    minLat: Math.min(...lats),
    maxLat: Math.max(...lats),
    minLng: Math.min(...lngs),
    maxLng: Math.max(...lngs),
  };
}

export function formatCoordinate(lat: number, lng: number): string {
  return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
}
