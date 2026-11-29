import type { IAlert } from "../models/Alert";
import type { IGeofence } from "../models/Geofence";
import type { IUser } from "../models/User";
import type {
  Geofence,
  GeofenceAlert,
  GeofenceShape,
  SessionUser,
} from "../types/contracts";

export function serializeUser(user: IUser): SessionUser {
  return {
    id: String(user._id),
    name: user.name,
    role: user.role,
  };
}

export function serializeGeofence(doc: IGeofence): Geofence {
  const shape: GeofenceShape =
    doc.shape.kind === "circle"
      ? {
          kind: "circle",
          center: {
            lat: doc.shape.center?.lat ?? 0,
            lng: doc.shape.center?.lng ?? 0,
          },
          radiusMeters: doc.shape.radiusMeters ?? 0,
        }
      : {
          kind: "polygon",
          vertices: (doc.shape.vertices ?? []).map((v) => ({
            lat: v.lat,
            lng: v.lng,
          })),
        };

  return {
    id: String(doc._id),
    name: doc.name,
    rule: doc.rule,
    severity: doc.severity,
    shape,
    enabled: doc.enabled,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function serializeAlert(doc: IAlert): GeofenceAlert {
  return {
    id: String(doc._id),
    geofenceId: doc.geofenceId,
    zoneName: doc.zoneName,
    breachType: doc.breachType,
    severity: doc.severity,
    status: doc.status,
    vehicle: {
      id: doc.vehicle.id,
      name: doc.vehicle.name,
      plate: doc.vehicle.plate,
      driver: doc.vehicle.driver ?? null,
    },
    lat: doc.lat,
    lng: doc.lng,
    speedKmh: doc.speedKmh,
    occurredAt: doc.occurredAt.toISOString(),
    acknowledgedAt: doc.acknowledgedAt ? doc.acknowledgedAt.toISOString() : null,
    acknowledgedBy: doc.acknowledgedBy ?? null,
    resolvedAt: doc.resolvedAt ? doc.resolvedAt.toISOString() : null,
    resolvedBy: doc.resolvedBy ?? null,
  };
}
