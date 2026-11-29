import bcrypt from "bcryptjs";
import Alert from "../models/Alert";
import Geofence from "../models/Geofence";
import User from "../models/User";
import Vehicle from "../models/Vehicle";
import { buildVehicleSnapshot } from "../services/fleetSimulator";
import { breachTypeFor } from "../utils/geo";

const MINUTE = 60_000;

export async function seedDatabase(): Promise<void> {
  const vehicleRows = Array.from({ length: 10 }, (_, index) => ({
    vehicleId: index + 1,
    name: `Fleet Vehicle ${String(index + 1).padStart(2, "0")}`,
    registration: `FD-${String(index + 1).padStart(4, "0")}`,
    driver: null,
    status: "active" as const,
    latitude: null,
    longitude: null,
    speedKmh: null,
    lastUpdatedAt: null,
  }));
  for (const vehicle of vehicleRows) {
    await Vehicle.updateOne({ vehicleId: vehicle.vehicleId }, { $setOnInsert: vehicle }, { upsert: true });
  }

  const userCount = await User.countDocuments();
  if (userCount === 0) {
    const [adminPassword, userPassword] = await Promise.all([
      bcrypt.hash("admin123", 10),
      bcrypt.hash("user123", 10),
    ]);

    await User.insertMany([
      {
        name: "Arjun Kumar R.",
        email: "admin@fleetdash.com",
        password: adminPassword,
        role: "admin",
      },
      {
        name: "Meera Nair",
        email: "user@fleetdash.com",
        password: userPassword,
        role: "user",
      },
    ]);
    console.log("Seeded default users (admin@fleetdash.com, user@fleetdash.com)");
  }

  let geofences = await Geofence.find().sort({ createdAt: 1 });
  if (geofences.length === 0) {
    geofences = await Geofence.insertMany([
      {
        name: "Operating Area",
        rule: "stay-inside",
        severity: "warning",
        shape: {
          kind: "polygon",
          vertices: [
            { lat: 12.84, lng: 77.5 },
            { lat: 12.83, lng: 77.72 },
            { lat: 12.98, lng: 77.78 },
            { lat: 13.12, lng: 77.7 },
            { lat: 13.11, lng: 77.52 },
            { lat: 12.97, lng: 77.46 },
          ],
        },
        enabled: true,
      },
      {
        name: "Electronic City Restricted",
        rule: "stay-outside",
        severity: "critical",
        shape: {
          kind: "circle",
          center: { lat: 12.845, lng: 77.665 },
          radiusMeters: 3500,
        },
        enabled: true,
      },
      {
        name: "Hebbal No-Entry Zone",
        rule: "stay-outside",
        severity: "critical",
        shape: {
          kind: "polygon",
          vertices: [
            { lat: 13.09, lng: 77.57 },
            { lat: 13.09, lng: 77.63 },
            { lat: 13.04, lng: 77.64 },
            { lat: 13.03, lng: 77.58 },
          ],
        },
        enabled: true,
      },
      {
        name: "Whitefield Depot",
        rule: "stay-inside",
        severity: "warning",
        shape: {
          kind: "circle",
          center: { lat: 12.975, lng: 77.75 },
          radiusMeters: 2500,
        },
        enabled: true,
      },
      {
        name: "Night Parking (disabled)",
        rule: "stay-outside",
        severity: "warning",
        shape: {
          kind: "circle",
          center: { lat: 12.93, lng: 77.55 },
          radiusMeters: 1500,
        },
        enabled: false,
      },
    ]);
    console.log("Seeded 5 default geofences");
  }

  const alertCount = await Alert.countDocuments();
  if (alertCount === 0 && geofences.length >= 4) {
    const [operating, electronic, hebbal, depot] = geofences;
    const zones = [
      operating,
      electronic,
      hebbal,
      depot,
      electronic,
      hebbal,
      operating,
      depot,
    ];
    const agesInMinutes = [3, 11, 26, 47, 95, 180, 320, 700];
    const statuses: Array<"active" | "acknowledged" | "resolved"> = [
      "active",
      "active",
      "acknowledged",
      "acknowledged",
      "resolved",
      "resolved",
      "resolved",
      "resolved",
    ];
    const baseLat = 12.9;
    const baseLng = 77.6;
    const now = Date.now();

    const alertsToInsert = zones.map((zone, index) => {
      const occurredAt = new Date(now - agesInMinutes[index] * MINUTE);
      const status = statuses[index];
      const ackAt = new Date(occurredAt.getTime() + 2 * MINUTE);
      const resolvedAt = new Date(occurredAt.getTime() + 9 * MINUTE);
      const vehicleId = 3 + index * 4;

      return {
        geofenceId: String(zone._id),
        zoneName: zone.name,
        breachType: breachTypeFor(zone.rule),
        severity: zone.severity,
        status,
        vehicle: buildVehicleSnapshot(vehicleId),
        lat: baseLat + index * 0.02,
        lng: baseLng + index * 0.015,
        speedKmh: index % 3 === 0 ? 0 : 35 + index * 4,
        occurredAt,
        acknowledgedAt: status === "active" ? null : ackAt,
        acknowledgedBy: status === "active" ? null : "Arjun Kumar R.",
        resolvedAt: status === "resolved" ? resolvedAt : null,
        resolvedBy: status === "resolved" ? "Arjun Kumar R." : null,
      };
    });

    await Alert.insertMany(alertsToInsert);
    console.log("Seeded 8 historic alerts");
  }
}
