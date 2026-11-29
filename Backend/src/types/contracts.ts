export type UserRole = "admin" | "user";

export interface SessionUser {
  id: string;
  name: string;
  role: UserRole;
}

export type AlertSeverity = "warning" | "critical";
export type AlertStatus = "active" | "acknowledged" | "resolved";
export type BreachType = "exit" | "entry";

export interface AlertVehicle {
  id: number;
  name: string;
  plate: string;
  driver: string | null;
}

export interface GeofenceAlert {
  id: string;
  geofenceId: string;
  zoneName: string;
  breachType: BreachType;
  severity: AlertSeverity;
  status: AlertStatus;
  vehicle: AlertVehicle;
  lat: number;
  lng: number;
  speedKmh: number;
  occurredAt: string;
  acknowledgedAt: string | null;
  acknowledgedBy: string | null;
  resolvedAt: string | null;
  resolvedBy: string | null;
}

export interface LatLng {
  lat: number;
  lng: number;
}

export type GeofenceRule = "stay-inside" | "stay-outside";

export interface CircleShape {
  kind: "circle";
  center: LatLng;
  radiusMeters: number;
}

export interface PolygonShape {
  kind: "polygon";
  vertices: LatLng[];
}

export type GeofenceShape = CircleShape | PolygonShape;

export interface Geofence {
  id: string;
  name: string;
  rule: GeofenceRule;
  severity: AlertSeverity;
  shape: GeofenceShape;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export type GeofenceInput = Omit<Geofence, "id" | "createdAt" | "updatedAt">;

export type GeofenceChange =
  | { action: "created" | "updated"; geofence: Geofence }
  | { action: "deleted"; id: string };

export type ApiErrorCode =
  | "BAD_REQUEST"
  | "VALIDATION_FAILED"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "UNAVAILABLE"
  | "INTERNAL";

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string;
    fieldErrors?: Record<string, string>;
  };
}

export interface ListResponse<T> {
  items: T[];
  nextCursor: string | null;
}

export type Tone = "primary" | "success" | "warning" | "error" | "info" | "muted";
export type StatId = "total-vehicles" | "active-drivers" | "on-route" | "maintenance-due";
export type FleetVehicleState = "moving" | "idle" | "stopped" | "maintenance";
export type TripStatus = "On Time" | "Delayed";

export interface StatDto {
  id: StatId;
  value: number;
  delta: string;
  deltaDirection: "up" | "down";
  deltaTone: Tone;
  series: number[];
}

export interface PerformanceBreakdown {
  onTime: number;
  delayed: number;
  cancelled: number;
  totalTrips: number;
}

export interface RecentVehicle {
  id: string;
  plate: string;
  driver: string;
  state: FleetVehicleState;
  location: string;
  updated: string;
}

export interface RecentTrip {
  id: string;
  plate: string;
  from: string;
  to: string;
  status: TripStatus;
  time: string;
}

export interface DashboardSummary {
  stats: StatDto[];
  performance: PerformanceBreakdown;
  recentVehicles: RecentVehicle[];
  recentTrips: RecentTrip[];
}

export type SocketChannel = "telemetry" | "alerts" | "geofences";

export interface SubscribeRequest {
  channels: SocketChannel[];
}

export interface SubscribeAck {
  ok: boolean;
  serverTime: string;
  error?: string;
}

export interface ServerToClientEvents {
  "telemetry:frame": (frame: Buffer | ArrayBuffer) => void;
  "geofence:alert": (alert: GeofenceAlert) => void;
  "geofence:alert:updated": (alert: GeofenceAlert) => void;
  "geofence:changed": (change: GeofenceChange) => void;
}

export interface ClientToServerEvents {
  subscribe: (request: SubscribeRequest, ack: (response: SubscribeAck) => void) => void;
}
