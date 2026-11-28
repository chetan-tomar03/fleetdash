import { MAP_FALLBACK_CENTER, MAP_FALLBACK_SPAN_DEG, MAP_MAX_SPAN_DEG, MAP_MIN_SPAN_DEG } from '../config/constants';
import type { Bounds } from '../lib/geo';

// The camera: which part of the world is visible, and how to convert between
// latitude/longitude and canvas pixels. Plain math, no DOM and no React.
//
// scale = pixels per degree of latitude. Longitude uses scale * cos(centerLat)
// so the map is not stretched sideways.
export class Viewport {
  centerLat: number = MAP_FALLBACK_CENTER.lat;
  centerLng: number = MAP_FALLBACK_CENTER.lng;
  scale = 1000;
  width = 1;
  height = 1;

  // Cached for the current frame by prepare().
  kx = 1;

  constructor() {
    this.prepare();
  }

  // Call once per frame (and after any change) before projecting points.
  prepare(): void {
    this.kx = this.scale * Math.cos((this.centerLat * Math.PI) / 180);
  }

  toX(lng: number): number {
    return this.width / 2 + (lng - this.centerLng) * this.kx;
  }

  toY(lat: number): number {
    return this.height / 2 - (lat - this.centerLat) * this.scale;
  }

  lngAt(x: number): number {
    return this.centerLng + (x - this.width / 2) / this.kx;
  }

  latAt(y: number): number {
    return this.centerLat - (y - this.height / 2) / this.scale;
  }

  pixelsPerMeter(): number {
    return this.scale / 111_320;
  }

  resize(width: number, height: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.clampScale();
  }

  panByPixels(dx: number, dy: number): void {
    this.centerLng -= dx / this.kx;
    this.centerLat += dy / this.scale;
    this.prepare();
  }

  // Zooms while keeping the point under (x, y) fixed on screen.
  zoomAt(factor: number, x: number, y: number): void {
    const lng = this.lngAt(x);
    const lat = this.latAt(y);
    this.scale *= factor;
    this.clampScale();
    this.prepare();
    // Latitude first: kx depends on centerLat, so it must be final before longitude is solved.
    this.centerLat = lat + (y - this.height / 2) / this.scale;
    this.prepare();
    this.centerLng = lng - (x - this.width / 2) / this.kx;
  }

  centerOn(lat: number, lng: number, minZoomSpanDeg?: number): void {
    this.centerLat = lat;
    this.centerLng = lng;
    // Zoom in when the camera is far out, never zoom out.
    if (minZoomSpanDeg !== undefined && this.height / this.scale > minZoomSpanDeg) {
      this.scale = this.height / minZoomSpanDeg;
      this.clampScale();
    }
    this.prepare();
  }

  fitBounds(bounds: Bounds, paddingPx = 40): void {
    const centerLat = (bounds.minLat + bounds.maxLat) / 2;
    const cosLat = Math.cos((centerLat * Math.PI) / 180);
    const latSpan = Math.max(bounds.maxLat - bounds.minLat, MAP_MIN_SPAN_DEG);
    const lngSpan = Math.max(bounds.maxLng - bounds.minLng, MAP_MIN_SPAN_DEG);
    const availableW = Math.max(1, this.width - paddingPx * 2);
    const availableH = Math.max(1, this.height - paddingPx * 2);

    this.centerLat = centerLat;
    this.centerLng = (bounds.minLng + bounds.maxLng) / 2;
    this.scale = Math.min(availableH / latSpan, availableW / (lngSpan * cosLat));
    this.clampScale();
    this.prepare();
  }

  resetToFallback(): void {
    this.fitBounds({
      minLat: MAP_FALLBACK_CENTER.lat - MAP_FALLBACK_SPAN_DEG / 2,
      maxLat: MAP_FALLBACK_CENTER.lat + MAP_FALLBACK_SPAN_DEG / 2,
      minLng: MAP_FALLBACK_CENTER.lng - MAP_FALLBACK_SPAN_DEG / 2,
      maxLng: MAP_FALLBACK_CENTER.lng + MAP_FALLBACK_SPAN_DEG / 2,
    });
  }

  private clampScale(): void {
    const min = this.height / MAP_MAX_SPAN_DEG;
    const max = this.height / MAP_MIN_SPAN_DEG;
    this.scale = Math.min(max, Math.max(min, this.scale));
  }
}
