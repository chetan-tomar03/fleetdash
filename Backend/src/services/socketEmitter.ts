import type { Server } from "socket.io";
import type {
  ClientToServerEvents,
  GeofenceAlert,
  GeofenceChange,
  ServerToClientEvents,
} from "../types/contracts";

export type FleetSocketServer = Server<ClientToServerEvents, ServerToClientEvents>;

let ioInstance: FleetSocketServer | null = null;

export function setSocketServer(io: FleetSocketServer): void {
  ioInstance = io;
}

export function getSocketServer(): FleetSocketServer | null {
  return ioInstance;
}

export function emitGeofenceAlert(alert: GeofenceAlert): void {
  ioInstance?.to("alerts").emit("geofence:alert", alert);
}

export function emitGeofenceAlertUpdated(alert: GeofenceAlert): void {
  ioInstance?.to("alerts").emit("geofence:alert:updated", alert);
}

export function emitGeofenceChanged(change: GeofenceChange): void {
  ioInstance?.to("geofences").emit("geofence:changed", change);
}
