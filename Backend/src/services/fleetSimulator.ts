import Alert from "../models/Alert";
import GeofenceModel from "../models/Geofence";
import Vehicle from "../models/Vehicle";
import type { AlertVehicle, Geofence } from "../types/contracts";
import { breachTypeFor, isInsideShape, isViolatingRule } from "../utils/geo";
import { serializeAlert, serializeGeofence } from "../utils/serializers";
import { emitGeofenceAlert, emitGeofenceAlertUpdated } from "./socketEmitter";

const FLEET_SIZE = 10;
const AUTO_RESOLVE_MIN_AGE_MS = 60_000;
export function buildVehicleSnapshot(id: number): AlertVehicle {
  return { id, name: `Fleet Vehicle ${String(id).padStart(2, "0")}`, plate: `FD-${String(id).padStart(4, "0")}`, driver: null };
}

class FleetService {
  readonly count = FLEET_SIZE;
  private lats = new Float32Array(FLEET_SIZE).fill(Number.NaN);
  private lngs = new Float32Array(FLEET_SIZE).fill(Number.NaN);
  private speeds = new Float32Array(FLEET_SIZE);
  private geofences: Geofence[] = [];
  private lastState = new Map<string, boolean>();
  private unresolvedKeys = new Set<string>();
  private checking = false;

  async initialize(): Promise<void> { await this.syncGeofencesFromDb(); await this.syncUnresolvedAlertsFromDb(); const vehicles = await Vehicle.find().sort({ vehicleId: 1 }).lean(); for (const v of vehicles) if (v.latitude !== null && v.longitude !== null) this.updateVehiclePosition(v.vehicleId, v.latitude, v.longitude, v.speedKmh ?? 0); }
  async syncGeofencesFromDb(): Promise<void> { this.geofences = (await GeofenceModel.find().sort({ createdAt: 1 })).map(serializeGeofence); }
  async syncUnresolvedAlertsFromDb(): Promise<void> { this.unresolvedKeys.clear(); for (const a of await Alert.find({ status: { $ne: "resolved" } }, { geofenceId: 1, vehicle: 1 }).lean()) if (a.vehicle) this.unresolvedKeys.add(`${a.geofenceId}|${a.vehicle.id}`); }
  upsertGeofence(g: Geofence): void { this.geofences = [...this.geofences.filter(x => x.id !== g.id), g]; if (!g.enabled) this.clearZone(g.id); }
  removeGeofence(id: string): void { this.geofences = this.geofences.filter(g => g.id !== id); this.clearZone(id); }
  markAlertResolved(zone: string, id: number): void { this.unresolvedKeys.delete(`${zone}|${id}`); }
  private clearZone(id: string): void { for (const key of this.lastState.keys()) if (key.startsWith(`${id}|`)) this.lastState.delete(key); }
  step(_seconds: number): void { /* External GPS ingestion is the only location source. */ }
  updateVehiclePosition(id: number, lat: number, lng: number, speed = 0): void { if (id < 1 || id > this.count || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return; const slot = id - 1; const wasKnown = Number.isFinite(this.lats[slot]) && Number.isFinite(this.lngs[slot]); this.lats[slot] = lat; this.lngs[slot] = lng; this.speeds[slot] = Math.max(0, speed); if (!wasKnown) for (const zone of this.geofences.filter(g => g.enabled)) this.lastState.set(`${zone.id}|${id}`, isViolatingRule(zone.rule, isInsideShape(lat, lng, zone.shape))); void this.checkGeofences(); }
  buildFullFrame(): Buffer { const buf = Buffer.alloc(this.count * 16); let records = 0; for (let i = 0; i < this.count; i++) { if (!Number.isFinite(this.lats[i]) || !Number.isFinite(this.lngs[i])) continue; const o = records++ * 16; buf.writeUInt32LE(i + 1, o); buf.writeFloatLE(this.lats[i], o + 4); buf.writeFloatLE(this.lngs[i], o + 8); buf.writeFloatLE(this.speeds[i], o + 12); } return buf.subarray(0, records * 16); }
  getMovingCount(): number { return this.speeds.reduce((n, speed, i) => n + (Number.isFinite(this.lats[i]) && speed > 2 ? 1 : 0), 0); }
  recordDashboardSample(): void {}
  getDashboardSnapshot() { const vehicles = Array.from({ length: this.count }, (_, i) => ({ ...buildVehicleSnapshot(i + 1), lat: this.lats[i], lng: this.lngs[i], speed: this.speeds[i] })).filter(v => Number.isFinite(v.lat) && Number.isFinite(v.lng)); return { totalVehicles: this.count, movingCount: this.getMovingCount(), activeDrivers: 0, totalSeries: Array(10).fill(this.count), driverSeries: Array(10).fill(0), onRouteSeries: Array(10).fill(this.getMovingCount()), recentVehicles: vehicles.slice(0, 5).map(v => ({ id: `v${v.id}`, plate: v.plate, driver: v.driver ?? "Unassigned", state: (v.speed > 2 ? "moving" : "idle") as "moving" | "idle", location: `${v.lat.toFixed(4)}, ${v.lng.toFixed(4)}`, updated: "GPS reported" })), recentTrips: [] }; }
  async checkGeofences(): Promise<void> { if (this.checking) return; this.checking = true; try { const zones = this.geofences.filter(g => g.enabled); for (let slot = 0; slot < this.count; slot++) { const lat = this.lats[slot], lng = this.lngs[slot]; if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue; const vehicleId = slot + 1; for (const zone of zones) { const key = `${zone.id}|${vehicleId}`; const violating = isViolatingRule(zone.rule, isInsideShape(lat, lng, zone.shape)); const was = this.lastState.get(key); this.lastState.set(key, violating); if (was === undefined || was || !violating || this.unresolvedKeys.has(key)) continue; if (await Alert.exists({ geofenceId: zone.id, "vehicle.id": vehicleId, status: { $ne: "resolved" } })) { this.unresolvedKeys.add(key); continue; } const vehicle = await Vehicle.findOne({ vehicleId }).lean(); const alert = await Alert.create({ geofenceId: zone.id, zoneName: zone.name, breachType: breachTypeFor(zone.rule), severity: zone.severity, status: "active", vehicle: { id: vehicleId, name: vehicle?.name ?? `Fleet Vehicle ${vehicleId}`, plate: vehicle?.registration ?? `FD-${String(vehicleId).padStart(4, "0")}`, driver: vehicle?.driver ?? null }, lat, lng, speedKmh: Math.round(this.speeds[slot]), occurredAt: new Date() }); this.unresolvedKeys.add(key); emitGeofenceAlert(serializeAlert(alert)); } } } catch (error) { console.error("Geofence check error:", error); } finally { this.checking = false; } }
}
export const fleetSimulator = new FleetService();
