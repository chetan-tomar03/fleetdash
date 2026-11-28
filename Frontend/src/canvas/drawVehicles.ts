import { MOVING_SPEED_THRESHOLD } from '../config/constants';
import { telemetryStore } from '../store/telemetryStore';
import { MAP_COLORS } from './colors';
import type { Viewport } from './viewport';

// Scratch buffers reused every frame, so drawing allocates nothing.
// Index 0 holds moving vehicles, index 1 holds idle vehicles.
interface Bucket {
  xs: Float32Array;
  ys: Float32Array;
  count: number;
}

let buckets: [Bucket, Bucket] = [
  { xs: new Float32Array(0), ys: new Float32Array(0), count: 0 },
  { xs: new Float32Array(0), ys: new Float32Array(0), count: 0 },
];

function ensureCapacity(capacity: number): void {
  if (buckets[0].xs.length >= capacity) return;
  const size = Math.max(capacity, 1024);
  buckets = [
    { xs: new Float32Array(size), ys: new Float32Array(size), count: 0 },
    { xs: new Float32Array(size), ys: new Float32Array(size), count: 0 },
  ];
}

export function vehicleRadius(view: Viewport): number {
  // Dots grow slowly when zooming in. Reference scale ~1000 px per degree.
  return Math.min(4.5, Math.max(1.8, 1.8 + 0.6 * Math.log2(view.scale / 1000)));
}

function fillBatch(ctx: CanvasRenderingContext2D, bucket: Bucket, radius: number, color: string): void {
  if (bucket.count === 0) return;
  ctx.fillStyle = color;
  ctx.beginPath();
  if (radius <= 2.6) {
    // Small dots: squares are much cheaper than arcs and look the same at this size.
    const size = radius * 2;
    for (let i = 0; i < bucket.count; i++) {
      ctx.rect(bucket.xs[i] - radius, bucket.ys[i] - radius, size, size);
    }
  } else {
    for (let i = 0; i < bucket.count; i++) {
      ctx.moveTo(bucket.xs[i] + radius, bucket.ys[i]);
      ctx.arc(bucket.xs[i], bucket.ys[i], radius, 0, Math.PI * 2);
    }
  }
  ctx.fill(); // one fill call per color, not one per vehicle
}

// Draws every vehicle that is inside the viewport. Returns how many were drawn.
export function drawVehicles(ctx: CanvasRenderingContext2D, view: Viewport): number {
  const count = telemetryStore.count;
  ensureCapacity(count);
  const [moving, idle] = buckets;
  moving.count = 0;
  idle.count = 0;

  const radius = vehicleRadius(view);
  const margin = radius + 1;
  const { lats, lngs, speeds } = telemetryStore; // re-read: arrays are replaced when they grow
  const { width, height, kx, scale, centerLat, centerLng } = view;
  const halfW = width / 2;
  const halfH = height / 2;

  for (let slot = 0; slot < count; slot++) {
    const x = halfW + (lngs[slot] - centerLng) * kx;
    if (x < -margin || x > width + margin) continue;
    const y = halfH - (lats[slot] - centerLat) * scale;
    if (y < -margin || y > height + margin) continue;

    const bucket = speeds[slot] > MOVING_SPEED_THRESHOLD ? moving : idle;
    bucket.xs[bucket.count] = x;
    bucket.ys[bucket.count] = y;
    bucket.count += 1;
  }

  fillBatch(ctx, idle, radius, MAP_COLORS.idle);
  fillBatch(ctx, moving, radius, MAP_COLORS.moving);
  return moving.count + idle.count;
}

// Finds the vehicle closest to a click, within maxDistancePx. Returns its id or null.
export function findVehicleAt(view: Viewport, x: number, y: number, maxDistancePx: number): number | null {
  const { lats, lngs, ids, count } = telemetryStore;
  let bestId: number | null = null;
  let bestDistance = maxDistancePx * maxDistancePx;

  for (let slot = 0; slot < count; slot++) {
    const dx = view.toX(lngs[slot]) - x;
    if (dx * dx > bestDistance) continue;
    const dy = view.toY(lats[slot]) - y;
    const distance = dx * dx + dy * dy;
    if (distance <= bestDistance) {
      bestDistance = distance;
      bestId = ids[slot];
    }
  }
  return bestId;
}
