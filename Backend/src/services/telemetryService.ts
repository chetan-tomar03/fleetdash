import { telemetryWorkerPool } from "../workers/workerPool";
import TelemetryBucket from "../models/TelemetryBucket";
import Vehicle from "../models/Vehicle";
import { fleetSimulator } from "./fleetSimulator";
import { isRedisReady, publishToRedis } from "../config/redis";
import { io } from "../server";

interface TelemetryReading {
  vehicleId: string;
  latitude: number;
  longitude: number;
  timestamp?: string | Date;
  speedKmh?: number;
}

interface WorkerResult {
  success: boolean;
  received: number;
  validCount: number;
  validReadings: TelemetryReading[];
  message?: string;
}

export async function processTelemetry(
  telemetry: unknown
): Promise<WorkerResult> {
  const result = await telemetryWorkerPool.execute(telemetry);

  if (!result.success) {
    throw new Error(result.message || "Telemetry processing failed");
  }

  const operations = [];
  const publishReadings: TelemetryReading[] = [];

  for (const reading of result.validReadings) {
    const timestamp = reading.timestamp
      ? new Date(reading.timestamp)
      : new Date();

    if (Number.isNaN(timestamp.getTime())) {
      continue;
    }

    const vehicleId = Number(reading.vehicleId.replace(/^Truck-/i, ""));
    if (!Number.isInteger(vehicleId) || vehicleId < 1 || vehicleId > 10) continue;
    const speedKmh = Number((reading as TelemetryReading & { speedKmh?: number }).speedKmh) || 0;
    await Vehicle.updateOne({ vehicleId }, { $set: { latitude: reading.latitude, longitude: reading.longitude, speedKmh, lastUpdatedAt: timestamp } });

    const bucketStart = new Date(timestamp);
    bucketStart.setUTCMinutes(0, 0, 0);

    const bucketEnd = new Date(bucketStart);
    bucketEnd.setUTCHours(bucketEnd.getUTCHours() + 1);

    operations.push({
      updateOne: {
        filter: {
          vehicleId: reading.vehicleId,
          bucketStart,
        },
        update: {
          $setOnInsert: {
            vehicleId: reading.vehicleId,
            bucketStart,
            bucketEnd,
          },
          $push: {
            readings: {
              latitude: reading.latitude,
              longitude: reading.longitude,
              timestamp,
            },
          },
          $inc: { count: 1 },
          $min: { minTime: timestamp },
          $max: { maxTime: timestamp },
        },
        upsert: true,
      },
    });

    publishReadings.push({
      ...reading,
      timestamp,
    });
    const readingSpeed = Number((reading as TelemetryReading & { speedKmh?: number }).speedKmh) || 0;
    fleetSimulator.updateVehiclePosition(vehicleId, reading.latitude, reading.longitude, readingSpeed);
    const frame = Buffer.alloc(16);
    frame.writeUInt32LE(vehicleId, 0); frame.writeFloatLE(reading.latitude, 4); frame.writeFloatLE(reading.longitude, 8); frame.writeFloatLE(readingSpeed, 12);
    io.to("telemetry").volatile.emit("telemetry:frame", frame);
  }

  if (operations.length > 0) {
    await TelemetryBucket.bulkWrite(operations, {
      ordered: true,
    });
  }

  if (publishReadings.length > 0 && isRedisReady()) {
    try {
      await publishToRedis(
        "fleetdash:telemetry",
        JSON.stringify(publishReadings)
      );
    } catch (error) {
      console.error("Redis publish failed:", error);
    }
  }

  return result;
}
