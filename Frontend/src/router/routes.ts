export const ROUTE_IDS = ['dashboard', 'live-tracking', 'vehicles', 'alerts', 'geofences', 'settings'] as const;

export type RouteId = (typeof ROUTE_IDS)[number];

export function isRouteId(value: string): value is RouteId {
  return (ROUTE_IDS as readonly string[]).includes(value);
}
