import "dotenv/config";
import express, {
  type NextFunction,
  type Request,
  type RequestHandler,
  type Response,
} from "express";
import cors from "cors";
import session from "express-session";
import MongoStore from "connect-mongo";
import mongoose from "mongoose";
import { v4 as uuidv4 } from "uuid";

import { corsOrigin } from "./config/cors";
import authRoutes from "./routes/authRoutes";
import dashboardRoutes from "./routes/dashboardRoutes";
import geofenceRoutes from "./routes/geofenceRoutes";
import alertRoutes from "./routes/alertRoutes";
import telemetryRoutes from "./routes/telemetryRoutes";
import vehicleRoutes from "./routes/vehicleRoutes";
import { AppError, sendError } from "./utils/errors";

const app = express();

app.set("trust proxy", 1);

app.use(
  cors({
    origin: corsOrigin,
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Accept", "Authorization"],
  })
);

app.use(express.json({ limit: "1mb" }));

let sessionMiddleware: RequestHandler | null = null;

export function getSessionMiddleware(): RequestHandler {
  if (!sessionMiddleware) {
    const store =
      mongoose.connection.readyState === 1
        ? MongoStore.create({ client: mongoose.connection.getClient() })
        : new session.MemoryStore();

    sessionMiddleware = session({
      name: "fleetdash.sid",
      secret:
        process.env.SESSION_SECRET ||
        "fleetdash-session-secret-change-in-production",
      genid: () => uuidv4(),
      resave: false,
      saveUninitialized: false,
      store,
      cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.COOKIE_SECURE === "true",
        maxAge: 7 * 24 * 60 * 60 * 1000,
      },
    });
  }
  return sessionMiddleware;
}

app.use((req: Request, res: Response, next: NextFunction) => {
  getSessionMiddleware()(req, res, next);
});

app.get("/", (_req: Request, res: Response) => {
  res.json({
    success: true,
    message: "FleetDash backend is running",
  });
});

app.get("/api/health", (_req: Request, res: Response) => {
  const dbConnected = mongoose.connection.readyState === 1;
  res.status(dbConnected ? 200 : 503).json({
    ok: dbConnected,
    status: dbConnected ? "healthy" : "degraded",
    db: dbConnected ? "connected" : "disconnected",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/geofences", geofenceRoutes);
app.use("/api/alerts", alertRoutes);
app.use("/api/telemetry", telemetryRoutes);
app.use("/api/vehicles", vehicleRoutes);

app.use("/api", (_req: Request, res: Response) => {
  sendError(res, 404, "NOT_FOUND", "Endpoint not found.");
});

app.use(
  (err: unknown, _req: Request, res: Response, _next: NextFunction): void => {
    if (err instanceof AppError) {
      sendError(res, err.status, err.code, err.message, err.fieldErrors);
      return;
    }

    if (
      err instanceof SyntaxError &&
      typeof (err as { status?: unknown }).status === "number" &&
      (err as unknown as { status: number }).status === 400 &&
      "body" in err
    ) {
      sendError(res, 400, "BAD_REQUEST", "Malformed JSON request body.");
      return;
    }

    if (err instanceof mongoose.Error.CastError) {
      sendError(res, 404, "NOT_FOUND", "Resource not found.");
      return;
    }

    if (err instanceof mongoose.Error.ValidationError) {
      const fieldErrors: Record<string, string> = {};
      for (const [key, val] of Object.entries(err.errors)) {
        fieldErrors[key] = val.message;
      }
      sendError(
        res,
        422,
        "VALIDATION_FAILED",
        "Please fix the highlighted fields.",
        fieldErrors
      );
      return;
    }

    if (err instanceof Error && err.message.includes("not allowed by CORS")) {
      sendError(res, 403, "FORBIDDEN", err.message);
      return;
    }

    console.error("Unhandled server error:", err);
    sendError(
      res,
      500,
      "INTERNAL",
      "An unexpected server error occurred."
    );
  }
);

export default app;
