import { shapeBounds } from '../lib/geo';
import type { Geofence, GeofenceShape } from '../types/geofence';
import { MAP_COLORS } from './colors';
import type { Viewport } from './viewport';

function traceShape(ctx: CanvasRenderingContext2D, shape: GeofenceShape, view: Viewport): void {
  ctx.beginPath();
  if (shape.kind === 'circle') {
    const radius = shape.radiusMeters * view.pixelsPerMeter();
    ctx.arc(view.toX(shape.center.lng), view.toY(shape.center.lat), radius, 0, Math.PI * 2);
    return;
  }
  shape.vertices.forEach((vertex, index) => {
    const x = view.toX(vertex.lng);
    const y = view.toY(vertex.lat);
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  if (shape.vertices.length >= 3) ctx.closePath();
}

function isShapeVisible(shape: GeofenceShape, view: Viewport): boolean {
  const bounds = shapeBounds(shape);
  return !(
    view.toX(bounds.maxLng) < 0 ||
    view.toX(bounds.minLng) > view.width ||
    view.toY(bounds.minLat) < 0 ||
    view.toY(bounds.maxLat) > view.height
  );
}

function shapeCenter(shape: GeofenceShape): { lat: number; lng: number } {
  if (shape.kind === 'circle') return shape.center;
  const count = shape.vertices.length || 1;
  return {
    lat: shape.vertices.reduce((sum, v) => sum + v.lat, 0) / count,
    lng: shape.vertices.reduce((sum, v) => sum + v.lng, 0) / count,
  };
}

function hexToRgba(hex: string, alpha: number): string {
  const value = parseInt(hex.slice(1), 16);
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${alpha})`;
}

export interface GeofenceLayerInput {
  geofences: readonly Geofence[];
  breachedZones: ReadonlySet<string>;
  highlightId: string | null;
  pulse: number; // 0..1, animation phase
}

export function drawGeofences(ctx: CanvasRenderingContext2D, view: Viewport, input: GeofenceLayerInput): void {
  ctx.lineWidth = 1.5;
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'center';

  for (const zone of input.geofences) {
    if (!isShapeVisible(zone.shape, view)) continue;

    const breached = zone.enabled && input.breachedZones.has(zone.id);
    const base = !zone.enabled
      ? MAP_COLORS.zoneDisabled
      : zone.rule === 'stay-inside'
        ? MAP_COLORS.zoneInside
        : MAP_COLORS.zoneOutside;
    const color = breached ? MAP_COLORS.breachActive : base;
    const highlighted = zone.id === input.highlightId;

    traceShape(ctx, zone.shape, view);
    ctx.fillStyle = hexToRgba(color, breached ? 0.1 + 0.1 * input.pulse : highlighted ? 0.2 : 0.08);
    ctx.fill();
    ctx.strokeStyle = hexToRgba(color, highlighted || breached ? 1 : 0.85);
    ctx.lineWidth = highlighted ? 2.5 : 1.5;
    ctx.setLineDash(zone.enabled ? [] : [6, 5]);
    ctx.stroke();
    ctx.setLineDash([]);

    const center = shapeCenter(zone.shape);
    const x = view.toX(center.lng);
    const y = view.toY(center.lat);
    if (x > 0 && x < view.width && y > 0 && y < view.height) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = MAP_COLORS.labelShadow;
      ctx.strokeText(zone.name, x, y);
      ctx.fillStyle = MAP_COLORS.label;
      ctx.fillText(zone.name, x, y);
    }
  }
}

// The zone being drawn in the admin editor: dashed outline plus a handle on each point.
export function drawDraftShape(ctx: CanvasRenderingContext2D, view: Viewport, shape: GeofenceShape): void {
  ctx.strokeStyle = MAP_COLORS.zoneInside;
  ctx.fillStyle = hexToRgba(MAP_COLORS.zoneInside, 0.14);
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 5]);
  traceShape(ctx, shape, view);
  if (shape.kind === 'polygon' && shape.vertices.length < 3) {
    ctx.stroke(); // an open line while the first points are placed
  } else {
    ctx.fill();
    ctx.stroke();
  }
  ctx.setLineDash([]);

  ctx.fillStyle = MAP_COLORS.selected;
  const points = shape.kind === 'polygon' ? shape.vertices : [shape.center];
  for (const point of points) {
    ctx.beginPath();
    ctx.arc(view.toX(point.lng), view.toY(point.lat), 4, 0, Math.PI * 2);
    ctx.fill();
  }
}
