import { Router, type Request, type Response } from "express";
import mongoose from "mongoose";
import Geofence from "../models/Geofence";
import { requireAdmin, requireAuth } from "../middleware/auth";
import { fleetSimulator } from "../services/fleetSimulator";
import { emitGeofenceChanged } from "../services/socketEmitter";
import { sendError } from "../utils/errors";
import { serializeGeofence } from "../utils/serializers";
import { validateGeofenceInput } from "../utils/validation";

const router = Router();

function paramId(req: Request): string {
  const raw = req.params.id;
  return Array.isArray(raw) ? raw[0] : raw;
}

router.get("/", requireAuth, async (_req: Request, res: Response) => {
  const docs = await Geofence.find().sort({ createdAt: 1 });
  res.status(200).json({
    items: docs.map(serializeGeofence),
    nextCursor: null,
  });
});

router.post("/", requireAuth, requireAdmin, async (req: Request, res: Response) => {
  const { fieldErrors, value } = validateGeofenceInput(req.body);
  if (!value || Object.keys(fieldErrors).length > 0) {
    sendError(
      res,
      422,
      "VALIDATION_FAILED",
      "Please fix the highlighted fields.",
      fieldErrors
    );
    return;
  }

  const created = await Geofence.create({
    name: value.name,
    rule: value.rule,
    severity: value.severity,
    shape: value.shape,
    enabled: value.enabled,
  });

  const geofence = serializeGeofence(created);
  fleetSimulator.upsertGeofence(geofence);
  emitGeofenceChanged({ action: "created", geofence });

  res.status(201).json(geofence);
});

router.put("/:id", requireAuth, requireAdmin, async (req: Request, res: Response) => {
  const id = paramId(req);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    sendError(res, 404, "NOT_FOUND", "Geofence not found.");
    return;
  }

  const { fieldErrors, value } = validateGeofenceInput(req.body);
  if (!value || Object.keys(fieldErrors).length > 0) {
    sendError(
      res,
      422,
      "VALIDATION_FAILED",
      "Please fix the highlighted fields.",
      fieldErrors
    );
    return;
  }

  const existing = await Geofence.findById(id);
  if (!existing) {
    sendError(res, 404, "NOT_FOUND", "Geofence not found.");
    return;
  }

  existing.name = value.name;
  existing.rule = value.rule;
  existing.severity = value.severity;
  existing.enabled = value.enabled;
  existing.shape =
    value.shape.kind === "circle"
      ? {
          kind: "circle",
          center: value.shape.center,
          radiusMeters: value.shape.radiusMeters,
          vertices: undefined,
        }
      : {
          kind: "polygon",
          center: undefined,
          radiusMeters: undefined,
          vertices: value.shape.vertices,
        };

  await existing.save();

  const geofence = serializeGeofence(existing);
  fleetSimulator.upsertGeofence(geofence);
  emitGeofenceChanged({ action: "updated", geofence });

  res.status(200).json(geofence);
});

router.delete("/:id", requireAuth, requireAdmin, async (req: Request, res: Response) => {
  const id = paramId(req);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    sendError(res, 404, "NOT_FOUND", "Geofence not found.");
    return;
  }

  const deleted = await Geofence.findByIdAndDelete(id);
  if (!deleted) {
    sendError(res, 404, "NOT_FOUND", "Geofence not found.");
    return;
  }

  fleetSimulator.removeGeofence(id);
  emitGeofenceChanged({ action: "deleted", id });

  res.status(204).send();
});

export default router;
