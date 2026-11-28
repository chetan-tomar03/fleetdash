import type { AlertStatus } from '../types/alert';
import { telemetryStore } from '../store/telemetryStore';
import { MAP_COLORS } from './colors';
import type { Viewport } from './viewport';

// Ring around every vehicle that has an unresolved alert.
// active = red and pulsing, acknowledged = amber and still.
export function drawBreaches(
  ctx: CanvasRenderingContext2D,
  view: Viewport,
  breaches: ReadonlyMap<number, AlertStatus>,
  pulse: number,
): void {
  ctx.lineWidth = 2;
  for (const [vehicleId, status] of breaches) {
    const slot = telemetryStore.slotOf(vehicleId);
    if (slot === undefined) continue;

    const x = view.toX(telemetryStore.lngs[slot]);
    const y = view.toY(telemetryStore.lats[slot]);
    if (x < -20 || x > view.width + 20 || y < -20 || y > view.height + 20) continue;

    const color = status === 'active' ? MAP_COLORS.breachActive : MAP_COLORS.breachAcknowledged;
    ctx.strokeStyle = color;

    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.stroke();

    if (status === 'active') {
      ctx.globalAlpha = 1 - pulse;
      ctx.beginPath();
      ctx.arc(x, y, 7 + 12 * pulse, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

// White ring around the vehicle the user clicked.
export function drawSelection(ctx: CanvasRenderingContext2D, view: Viewport, vehicleId: number): void {
  const slot = telemetryStore.slotOf(vehicleId);
  if (slot === undefined) return;
  ctx.strokeStyle = MAP_COLORS.selected;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(view.toX(telemetryStore.lngs[slot]), view.toY(telemetryStore.lats[slot]), 10, 0, Math.PI * 2);
  ctx.stroke();
}
