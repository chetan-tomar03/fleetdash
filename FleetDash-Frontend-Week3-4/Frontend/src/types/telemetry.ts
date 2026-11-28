export type ConnectionStatus =
  | 'mock'
  | 'connecting'
  | 'connected'
  | 'disconnected'
  | 'error';

export interface VehiclePosition {
  id: number;
  lat: number;
  lng: number;
  speed: number; // km/h
}

export interface TelemetryStats {
  framesPerSec: number;
  recordsPerSec: number;
  vehicles: number;
  droppedFrames: number;
  appRenders: number;
  canvasFps: number;
  drawMs: number;
  visibleVehicles: number;
}

export type StatusFilter = 'all' | 'moving' | 'idle';

export interface VehicleFilters {
  query: string;
  status: StatusFilter;
}
