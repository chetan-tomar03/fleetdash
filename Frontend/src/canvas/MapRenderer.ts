import type { AlertStatus } from '../types/alert';
import type { Geofence, GeofenceShape } from '../types/geofence';
import { drawBreaches, drawSelection } from './drawBreaches';
import { drawDraftShape, drawGeofences } from './drawGeofences';
import { drawVehicles } from './drawVehicles';
import type { Viewport } from './viewport';

const MAX_DEVICE_PIXEL_RATIO = 2; // above this the extra sharpness is not worth the fill cost
const PULSE_PERIOD_MS = 1400;

// Everything one frame needs. The hook fills this from refs and stores.
export interface FrameInput {
  now: number;
  geofences: readonly Geofence[];
  showGeofences: boolean;
  breaches: ReadonlyMap<number, AlertStatus>;
  breachedZones: ReadonlySet<string>;
  highlightGeofenceId: string | null;
  draft: GeofenceShape | null;
  selectedVehicleId: number | null;
  animate: boolean; // false when the user prefers reduced motion
}

// Owns the 2D context and paints one frame on request. It does NOT run its own loop:
// useMapCanvas calls render() from a single requestAnimationFrame loop.
export class MapRenderer {
  private readonly ctx: CanvasRenderingContext2D;
  private dpr = 1;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    readonly view: Viewport,
  ) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is not supported in this browser');
    this.ctx = ctx;
  }

  // Match the canvas bitmap to its CSS size so lines stay sharp on retina screens.
  resize(cssWidth: number, cssHeight: number): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, MAX_DEVICE_PIXEL_RATIO);
    this.canvas.width = Math.max(1, Math.round(cssWidth * this.dpr));
    this.canvas.height = Math.max(1, Math.round(cssHeight * this.dpr));
    this.view.resize(cssWidth, cssHeight);
  }

  // Paints everything and returns how many vehicles were inside the viewport.
  render(input: FrameInput): number {
    const { ctx, view } = this;
    view.prepare();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, view.width, view.height); // transparent: the CSS grid shows through

    const pulse = input.animate ? (input.now % PULSE_PERIOD_MS) / PULSE_PERIOD_MS : 0;

    if (input.showGeofences) {
      drawGeofences(ctx, view, {
        geofences: input.geofences,
        breachedZones: input.breachedZones,
        highlightId: input.highlightGeofenceId,
        pulse,
      });
    }
    const visible = drawVehicles(ctx, view);
    drawBreaches(ctx, view, input.breaches, pulse);
    if (input.selectedVehicleId !== null) drawSelection(ctx, view, input.selectedVehicleId);
    if (input.draft) drawDraftShape(ctx, view, input.draft);
    return visible;
  }
}
