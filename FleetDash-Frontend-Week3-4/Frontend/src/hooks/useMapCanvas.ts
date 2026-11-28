import { useCallback, useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { MapRenderer } from '../canvas/MapRenderer';
import type { FrameInput } from '../canvas/MapRenderer';
import { findVehicleAt } from '../canvas/drawVehicles';
import { Viewport } from '../canvas/viewport';
import { alertStore } from '../store/alertStore';
import { geofenceStore } from '../store/geofenceStore';
import { clearMapFocus, mapFocusStore } from '../store/mapFocusStore';
import type { MapFocus } from '../store/mapFocusStore';
import { telemetryStore } from '../store/telemetryStore';
import { canvasStats } from '../lib/renderProbe';
import type { Bounds } from '../lib/geo';
import type { GeofenceShape, LatLng } from '../types/geofence';

const GRID_SIZE_PX = 40; // must match the CSS grid in index.css
const CLICK_MOVE_TOLERANCE_PX = 4;
const VEHICLE_HIT_RADIUS_PX = 12;
const ZOOM_STEP = 1.5;
const KEY_PAN_PX = 60;

export interface MapCanvasOptions {
  showGeofences: boolean;
  highlightGeofenceId: string | null;
  draft: GeofenceShape | null;
  selectedVehicleId: number | null;
  scrollZoom: boolean; // wheel zooms without Ctrl/Cmd
  onPickPoint: ((point: LatLng) => void) | undefined; // set while an admin draws a zone
  onSelectVehicle: (id: number | null) => void;
}

export interface MapCanvasControls {
  zoomIn: () => void;
  zoomOut: () => void;
  fit: () => void;
}

interface DragState {
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  moved: boolean;
}

function fleetBounds(): Bounds | null {
  const { count, lats, lngs } = telemetryStore;
  if (count === 0) return null;
  const bounds: Bounds = { minLat: Infinity, maxLat: -Infinity, minLng: Infinity, maxLng: -Infinity };
  for (let slot = 0; slot < count; slot++) {
    bounds.minLat = Math.min(bounds.minLat, lats[slot]);
    bounds.maxLat = Math.max(bounds.maxLat, lats[slot]);
    bounds.minLng = Math.min(bounds.minLng, lngs[slot]);
    bounds.maxLng = Math.max(bounds.maxLng, lngs[slot]);
  }
  return bounds;
}

// Runs the whole map: ONE requestAnimationFrame loop, pan / zoom / click handling,
// resize handling and store subscriptions. React is only involved at setup and cleanup.
export function useMapCanvas(
  options: MapCanvasOptions,
): { containerRef: RefObject<HTMLElement>; canvasRef: RefObject<HTMLCanvasElement>; controls: MapCanvasControls } {
  const containerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewRef = useRef<Viewport | null>(null);
  if (viewRef.current === null) viewRef.current = new Viewport();
  const view = viewRef.current;

  const dirtyRef = useRef(true); // "something changed, paint on the next frame"
  const userMovedRef = useRef(false); // stops auto-fit once the user pans or zooms

  // Always hold the latest options without restarting the loop.
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
    dirtyRef.current = true;
  });

  const zoomBy = useCallback(
    (factor: number) => {
      view.zoomAt(factor, view.width / 2, view.height / 2);
      userMovedRef.current = true;
      dirtyRef.current = true;
    },
    [view],
  );

  const fit = useCallback(() => {
    const bounds = fleetBounds();
    if (bounds) view.fitBounds(bounds);
    else view.resetToFallback();
    userMovedRef.current = false;
    dirtyRef.current = true;
  }, [view]);

  const controls: MapCanvasControls = {
    zoomIn: useCallback(() => zoomBy(ZOOM_STEP), [zoomBy]),
    zoomOut: useCallback(() => zoomBy(1 / ZOOM_STEP), [zoomBy]),
    fit,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const renderer = new MapRenderer(canvas, view);
    let sized = false; // true after the first ResizeObserver callback; the camera math needs a real size
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const markDirty = () => {
      dirtyRef.current = true;
    };

    // ---- stores ----
    const unsubscribeAlerts = alertStore.subscribe(markDirty);
    const unsubscribeGeofences = geofenceStore.subscribe(markDirty);

    function applyFocus(focus: MapFocus | null): void {
      if (!focus || !sized) return;
      view.centerOn(focus.lat, focus.lng, focus.spanDeg);
      userMovedRef.current = true;
      optionsRef.current.onSelectVehicle(focus.vehicleId);
      clearMapFocus();
      markDirty();
    }
    const unsubscribeFocus = mapFocusStore.subscribe(() => applyFocus(mapFocusStore.getState().focus));

    // ---- size ----
    const resizeObserver = new ResizeObserver((entries) => {
      const rect = entries[0].contentRect;
      renderer.resize(rect.width, rect.height);
      markDirty();
      if (!sized) {
        sized = true;
        applyFocus(mapFocusStore.getState().focus); // a request made before this map existed
      }
    });
    resizeObserver.observe(container);

    // ---- pointer: drag to pan, click to select / pick ----
    let drag: DragState | null = null;
    let suppressNextClick = false;

    function localPoint(event: PointerEvent | MouseEvent | WheelEvent): { x: number; y: number } {
      const rect = canvas!.getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    }

    function onPointerDown(event: PointerEvent): void {
      if (event.button !== 0) return;
      canvas!.setPointerCapture(event.pointerId);
      drag = { startX: event.clientX, startY: event.clientY, lastX: event.clientX, lastY: event.clientY, moved: false };
    }

    function onPointerMove(event: PointerEvent): void {
      if (!drag) return;
      if (!drag.moved) {
        const travelled = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
        if (travelled < CLICK_MOVE_TOLERANCE_PX) return;
        drag.moved = true;
        canvas!.classList.add('is-dragging');
      }
      view.panByPixels(event.clientX - drag.lastX, event.clientY - drag.lastY);
      drag.lastX = event.clientX;
      drag.lastY = event.clientY;
      userMovedRef.current = true;
      markDirty();
    }

    function onPointerUp(event: PointerEvent): void {
      if (!drag) return;
      const wasDrag = drag.moved;
      drag = null;
      canvas!.classList.remove('is-dragging');
      if (wasDrag) {
        // The browser still fires "click" after a drag. Block it so the dashboard
        // card does not enlarge when the user only panned the map.
        suppressNextClick = true;
        window.setTimeout(() => {
          suppressNextClick = false;
        }, 0);
        return;
      }
      const { x, y } = localPoint(event);
      const { onPickPoint, onSelectVehicle } = optionsRef.current;
      if (onPickPoint) {
        onPickPoint({ lat: view.latAt(y), lng: view.lngAt(x) });
      } else {
        onSelectVehicle(findVehicleAt(view, x, y, VEHICLE_HIT_RADIUS_PX));
      }
    }

    function onClickCapture(event: MouseEvent): void {
      if (suppressNextClick) {
        event.stopPropagation();
        suppressNextClick = false;
      }
    }

    function onWheel(event: WheelEvent): void {
      if (!optionsRef.current.scrollZoom && !event.ctrlKey && !event.metaKey) return; // let the page scroll
      event.preventDefault();
      const { x, y } = localPoint(event);
      view.zoomAt(Math.exp(-event.deltaY * 0.0015), x, y);
      userMovedRef.current = true;
      markDirty();
    }

    function onKeyDown(event: KeyboardEvent): void {
      const panKeys: Record<string, [number, number]> = {
        ArrowLeft: [KEY_PAN_PX, 0],
        ArrowRight: [-KEY_PAN_PX, 0],
        ArrowUp: [0, KEY_PAN_PX],
        ArrowDown: [0, -KEY_PAN_PX],
      };
      const pan = panKeys[event.key];
      if (pan) {
        view.panByPixels(pan[0], pan[1]);
      } else if (event.key === '+' || event.key === '=') {
        view.zoomAt(ZOOM_STEP, view.width / 2, view.height / 2);
      } else if (event.key === '-') {
        view.zoomAt(1 / ZOOM_STEP, view.width / 2, view.height / 2);
      } else if (event.key === '0') {
        fit();
        return;
      } else {
        return;
      }
      event.preventDefault();
      userMovedRef.current = true;
      markDirty();
    }

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('keydown', onKeyDown);
    container.addEventListener('click', onClickCapture, true);

    // ---- the one animation loop ----
    let rafId = 0;
    let lastFramesReceived = -1;
    let fitted = false;
    let fpsStart = performance.now();
    let fpsFrames = 0;
    let gridX = NaN;
    let gridY = NaN;

    const frameInput: FrameInput = {
      now: 0,
      geofences: [],
      showGeofences: true,
      breaches: alertStore.getState().breaches,
      breachedZones: alertStore.getState().breachedZones,
      highlightGeofenceId: null,
      draft: null,
      selectedVehicleId: null,
      animate: true,
    };

    function frame(now: number): void {
      rafId = window.requestAnimationFrame(frame);

      if (!sized) return;

      fpsFrames += 1;
      if (now - fpsStart >= 1000) {
        canvasStats.fps = Math.round((fpsFrames * 1000) / (now - fpsStart));
        fpsStart = now;
        fpsFrames = 0;
      }

      // Zoom to the whole fleet once, as soon as the first positions arrive.
      if (!fitted && !userMovedRef.current && telemetryStore.count > 0) {
        const bounds = fleetBounds();
        if (bounds) view.fitBounds(bounds);
        fitted = true;
        dirtyRef.current = true;
      }

      const alerts = alertStore.getState();
      const animate = !reducedMotion.matches;
      const pulsing = animate && alerts.activeCount > 0;
      const dataChanged = telemetryStore.framesReceived !== lastFramesReceived;
      if (!dirtyRef.current && !dataChanged && !pulsing) return; // nothing to paint

      dirtyRef.current = false;
      lastFramesReceived = telemetryStore.framesReceived;

      const opts = optionsRef.current;
      frameInput.now = now;
      frameInput.geofences = geofenceStore.getState().items;
      frameInput.showGeofences = opts.showGeofences;
      frameInput.breaches = alerts.breaches;
      frameInput.breachedZones = alerts.breachedZones;
      frameInput.highlightGeofenceId = opts.highlightGeofenceId;
      frameInput.draft = opts.draft;
      frameInput.selectedVehicleId = opts.selectedVehicleId;
      frameInput.animate = animate;

      const started = performance.now();
      canvasStats.visible = renderer.render(frameInput);
      canvasStats.drawMs = canvasStats.drawMs * 0.9 + (performance.now() - started) * 0.1;

      // Keep the CSS grid anchored to the world so it moves with the map.
      const nextGridX = (((view.width / 2 - view.centerLng * view.kx) % GRID_SIZE_PX) + GRID_SIZE_PX) % GRID_SIZE_PX;
      const nextGridY = (((view.height / 2 + view.centerLat * view.scale) % GRID_SIZE_PX) + GRID_SIZE_PX) % GRID_SIZE_PX;
      if (nextGridX !== gridX || nextGridY !== gridY) {
        gridX = nextGridX;
        gridY = nextGridY;
        container!.style.backgroundPosition = `${gridX}px ${gridY}px, ${gridX}px ${gridY}px, 0 0`;
      }
    }
    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      unsubscribeAlerts();
      unsubscribeGeofences();
      unsubscribeFocus();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('keydown', onKeyDown);
      container.removeEventListener('click', onClickCapture, true);
      container.style.backgroundPosition = '';
    };
  }, [view, fit]);

  return { containerRef, canvasRef, controls };
}
