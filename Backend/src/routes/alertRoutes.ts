import { Router, type Request, type Response } from "express";
import mongoose from "mongoose";
import Alert from "../models/Alert";
import { requireAdmin, requireAuth } from "../middleware/auth";
import { fleetSimulator } from "../services/fleetSimulator";
import { emitGeofenceAlertUpdated } from "../services/socketEmitter";
import type { AlertSeverity, AlertStatus } from "../types/contracts";
import { sendError } from "../utils/errors";
import { serializeAlert } from "../utils/serializers";

const router = Router();

const VALID_STATUSES = new Set<AlertStatus>(["active", "acknowledged", "resolved"]);
const VALID_SEVERITIES = new Set<AlertSeverity>(["warning", "critical"]);

function paramId(req: Request): string {
  const raw = req.params.id;
  return Array.isArray(raw) ? raw[0] : raw;
}

function encodeCursor(occurredAt: Date, id: string): string {
  return Buffer.from(`${occurredAt.toISOString()}|${id}`, "utf8").toString("base64url");
}

function decodeCursor(cursor: string): { occurredAt: Date; id: mongoose.Types.ObjectId } | null {
  try {
    const decoded = Buffer.from(cursor, "base64url").toString("utf8");
    const [iso, idStr] = decoded.split("|");
    if (!iso || !idStr || !mongoose.Types.ObjectId.isValid(idStr)) return null;
    const occurredAt = new Date(iso);
    if (Number.isNaN(occurredAt.getTime())) return null;
    return { occurredAt, id: new mongoose.Types.ObjectId(idStr) };
  } catch {
    return null;
  }
}

router.get("/", requireAuth, async (req: Request, res: Response) => {
  const filter: Record<string, unknown> = {};

  if (req.query.status !== undefined) {
    const status = String(req.query.status) as AlertStatus;
    if (!VALID_STATUSES.has(status)) {
      sendError(res, 400, "BAD_REQUEST", "Invalid status filter.");
      return;
    }
    filter.status = status;
  }

  if (req.query.severity !== undefined) {
    const severity = String(req.query.severity) as AlertSeverity;
    if (!VALID_SEVERITIES.has(severity)) {
      sendError(res, 400, "BAD_REQUEST", "Invalid severity filter.");
      return;
    }
    filter.severity = severity;
  }

  let limit = 100;
  if (req.query.limit !== undefined) {
    const parsed = Number(req.query.limit);
    if (!Number.isInteger(parsed) || parsed < 1) {
      sendError(res, 400, "BAD_REQUEST", "Limit must be a positive integer.");
      return;
    }
    limit = Math.min(parsed, 500);
  }

  if (req.query.cursor !== undefined) {
    const parsedCursor = decodeCursor(String(req.query.cursor));
    if (!parsedCursor) {
      sendError(res, 400, "BAD_REQUEST", "Invalid pagination cursor.");
      return;
    }
    filter.$or = [
      { occurredAt: { $lt: parsedCursor.occurredAt } },
      { occurredAt: parsedCursor.occurredAt, _id: { $lt: parsedCursor.id } },
    ];
  }

  const docs = await Alert.find(filter)
    .sort({ occurredAt: -1, _id: -1 })
    .limit(limit + 1);

  const hasMore = docs.length > limit;
  const pageDocs = hasMore ? docs.slice(0, limit) : docs;
  const lastDoc = pageDocs[pageDocs.length - 1];
  const nextCursor =
    hasMore && lastDoc ? encodeCursor(lastDoc.occurredAt, String(lastDoc._id)) : null;

  res.status(200).json({
    items: pageDocs.map(serializeAlert),
    nextCursor,
  });
});

router.post("/:id/acknowledge", requireAuth, async (req: Request, res: Response) => {
  const id = paramId(req);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    sendError(res, 404, "NOT_FOUND", "Alert not found.");
    return;
  }

  const alert = await Alert.findById(id);
  if (!alert) {
    sendError(res, 404, "NOT_FOUND", "Alert not found.");
    return;
  }

  if (alert.status === "resolved") {
    sendError(res, 409, "CONFLICT", "This alert has already been resolved.");
    return;
  }

  if (alert.status === "acknowledged") {
    res.status(200).json(serializeAlert(alert));
    return;
  }

  alert.status = "acknowledged";
  alert.acknowledgedAt = new Date();
  alert.acknowledgedBy = req.user?.name ?? "Operator";
  await alert.save();

  const serialized = serializeAlert(alert);
  emitGeofenceAlertUpdated(serialized);

  res.status(200).json(serialized);
});

router.post("/:id/resolve", requireAuth, requireAdmin, async (req: Request, res: Response) => {
  const id = paramId(req);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    sendError(res, 404, "NOT_FOUND", "Alert not found.");
    return;
  }

  const alert = await Alert.findById(id);
  if (!alert) {
    sendError(res, 404, "NOT_FOUND", "Alert not found.");
    return;
  }

  if (alert.status === "resolved") {
    sendError(res, 409, "CONFLICT", "This alert has already been resolved.");
    return;
  }

  const now = new Date();
  const actor = req.user?.name ?? "Admin";
  alert.status = "resolved";
  alert.acknowledgedAt = alert.acknowledgedAt ?? now;
  alert.acknowledgedBy = alert.acknowledgedBy ?? actor;
  alert.resolvedAt = now;
  alert.resolvedBy = actor;
  await alert.save();

  fleetSimulator.markAlertResolved(alert.geofenceId, alert.vehicle.id);

  const serialized = serializeAlert(alert);
  emitGeofenceAlertUpdated(serialized);

  res.status(200).json(serialized);
});

export default router;
