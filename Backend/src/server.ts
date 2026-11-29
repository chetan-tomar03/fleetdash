import "dotenv/config";
import { createServer } from "http";
import { Server } from "socket.io";

import app, { getSessionMiddleware } from "./app";
import { corsOrigin } from "./config/cors";
import { connectDB } from "./config/db";
import { connectRedis, subscribeToRedis } from "./config/redis";
import { seedDatabase } from "./seeds/seedData";
import { fleetSimulator } from "./services/fleetSimulator";
import { setSocketServer } from "./services/socketEmitter";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
  SocketChannel,
} from "./types/contracts";

const PORT = Number(process.env.PORT) || 5000;
const TELEMETRY_INTERVAL_MS = 1000; // polling broadcast from latest real GPS state
const GEOFENCE_CHECK_INTERVAL_MS = 500;
const DASHBOARD_SAMPLE_INTERVAL_MS = 5000;

const httpServer = createServer(app);

export const io = new Server<ClientToServerEvents, ServerToClientEvents>(
  httpServer,
  {
    transports: ["websocket"],
    cors: {
      origin: corsOrigin,
      credentials: true,
      methods: ["GET", "POST"],
    },
  }
);

setSocketServer(io);

const VALID_CHANNELS = new Set<SocketChannel>([
  "telemetry",
  "alerts",
  "geofences",
]);

io.on("connection", (socket) => {
  console.log("Socket client connected:", socket.id);

  socket.on("subscribe", (request, ack) => {
    const requested = Array.isArray(request?.channels)
      ? request.channels.filter((ch): ch is SocketChannel =>
          VALID_CHANNELS.has(ch)
        )
      : [];

    if (requested.length === 0) {
      if (typeof ack === "function") {
        ack({
          ok: false,
          serverTime: new Date().toISOString(),
          error: "No valid channels requested.",
        });
      }
      return;
    }

    for (const channel of requested) {
      void socket.join(channel);
    }

    if (typeof ack === "function") {
      ack({
        ok: true,
        serverTime: new Date().toISOString(),
      });
    }

    if (requested.includes("telemetry")) {
      socket.emit("telemetry:frame", fleetSimulator.buildFullFrame());
    }
  });

  socket.on("disconnect", (reason) => {
    console.log("Socket client disconnected:", socket.id, reason);
  });
});

interface ExternalTelemetryReading {
  vehicleId: string;
  latitude: number;
  longitude: number;
  speedKmh?: number;
}

function parseNumericVehicleId(raw: string): number | null {
  const direct = Number(raw);
  if (Number.isInteger(direct) && direct >= 1 && direct <= fleetSimulator.count) {
    return direct;
  }
  const match = /^Truck-(\d+)$/i.exec(raw.trim());
  if (match) {
    const parsed = Number(match[1]);
    if (Number.isInteger(parsed) && parsed >= 1 && parsed <= fleetSimulator.count) {
      return parsed;
    }
  }
  return null;
}

async function startServer(): Promise<void> {
  try {
    await connectDB();
    getSessionMiddleware();

    await seedDatabase();
    await fleetSimulator.initialize();

    const redisConnected = await connectRedis();
    if (redisConnected) {
      await subscribeToRedis("fleetdash:telemetry", (message) => {
        try {
          const readings: ExternalTelemetryReading[] = JSON.parse(message);
          for (const reading of readings) {
            const numericId = parseNumericVehicleId(reading.vehicleId);
            if (numericId !== null) {
              fleetSimulator.updateVehiclePosition(
                numericId,
                reading.latitude,
                reading.longitude,
                reading.speedKmh
              );
            }
          }
        } catch (error) {
          console.error("Invalid Redis telemetry message:", error);
        }
      });
    }

    // Broadcast persisted/provider-reported fleet locations; no synthetic position updates.
    setInterval(() => {
      const telemetryRoom = io.sockets.adapter.rooms.get("telemetry");
      if (telemetryRoom && telemetryRoom.size > 0) {
        const frame = fleetSimulator.buildFullFrame();
        io.to("telemetry").volatile.emit("telemetry:frame", frame);
      }
    }, TELEMETRY_INTERVAL_MS);

    // Periodic dashboard sparkline sampling
    setInterval(() => {
      fleetSimulator.recordDashboardSample();
    }, DASHBOARD_SAMPLE_INTERVAL_MS);

    httpServer.listen(PORT, () => {
      console.log(`FleetDash backend running on port ${PORT}`);
      console.log("Socket.io binary streaming is ready (16-byte records, provider GPS state only)");
    });
  } catch (error) {
    console.error("Failed to start FleetDash backend:", error);
    process.exit(1);
  }
}

void startServer();
