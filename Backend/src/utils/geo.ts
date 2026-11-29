import type { BreachType, GeofenceRule, GeofenceShape, LatLng } from "../types/contracts";

export const METERS_PER_DEG_LAT = 111_320;

export function metersPerDegLng(lat: number): number {
  return METERS_PER_DEG_LAT * Math.cos((lat * Math.PI) / 180);
}

// Flat-earth distance check, accurate to well under 1% for zones smaller than ~50 km.
export function isInsideCircle(
  lat: number,
  lng: number,
  center: LatLng,
  radiusMeters: number
): boolean {
  const dy = (lat - center.lat) * METERS_PER_DEG_LAT;
  const dx = (lng - center.lng) * metersPerDegLng(center.lat);
  return dx * dx + dy * dy <= radiusMeters * radiusMeters;
}

// Ray casting: counts how many polygon edges a horizontal ray crosses.
export function isInsidePolygon(
  lat: number,
  lng: number,
  vertices: readonly LatLng[]
): boolean {
  let inside = false;
  for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
    const a = vertices[i];
    const b = vertices[j];
    const crosses =
      a.lat > lat !== b.lat > lat &&
      lng < ((b.lng - a.lng) * (lat - a.lat)) / (b.lat - a.lat) + a.lng;
    if (crosses) inside = !inside;
  }
  return inside;
}

export function isInsideShape(
  lat: number,
  lng: number,
  shape: GeofenceShape
): boolean {
  return shape.kind === "circle"
    ? isInsideCircle(lat, lng, shape.center, shape.radiusMeters)
    : isInsidePolygon(lat, lng, shape.vertices);
}

// True when a vehicle at this position breaks the zone's rule.
export function isViolatingRule(rule: GeofenceRule, inside: boolean): boolean {
  return rule === "stay-inside" ? !inside : inside;
}

export function breachTypeFor(rule: GeofenceRule): BreachType {
  return rule === "stay-inside" ? "exit" : "entry";
}
