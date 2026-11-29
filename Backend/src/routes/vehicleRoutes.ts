import { Router, type Request, type Response } from "express";
import Vehicle from "../models/Vehicle";
import { requireAdmin, requireAuth } from "../middleware/auth";
import { sendError } from "../utils/errors";

const router = Router();
router.get("/", requireAuth, async (_req: Request, res: Response) => {
  const items = await Vehicle.find().sort({ vehicleId: 1 }).lean();
  res.json({ items: items.map((v) => ({ id: v.vehicleId, name: v.name, registration: v.registration, driver: v.driver, status: v.status, latitude: v.latitude, longitude: v.longitude, speedKmh: v.speedKmh, lastUpdatedAt: v.lastUpdatedAt })) });
});
router.put("/:id", requireAuth, requireAdmin, async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1 || id > 10) { sendError(res, 404, "NOT_FOUND", "Vehicle not found."); return; }
  const { name, registration, driver, status } = req.body ?? {};
  const fieldErrors: Record<string, string> = {};
  if (typeof name !== "string" || !name.trim() || name.trim().length > 80) fieldErrors.name = "Enter a name up to 80 characters.";
  if (typeof registration !== "string" || !registration.trim() || registration.trim().length > 20) fieldErrors.registration = "Enter a registration up to 20 characters.";
  if (driver !== null && driver !== undefined && typeof driver !== "string") fieldErrors.driver = "Driver must be text or null.";
  if (!["active", "maintenance", "inactive"].includes(status)) fieldErrors.status = "Choose a valid vehicle status.";
  if (Object.keys(fieldErrors).length) { sendError(res, 422, "VALIDATION_FAILED", "Please fix the highlighted fields.", fieldErrors); return; }
  try {
    const vehicle = await Vehicle.findOneAndUpdate({ vehicleId: id }, { $set: { name: name.trim(), registration: registration.trim().toUpperCase(), driver: driver?.trim() || null, status } }, { new: true, runValidators: true });
    if (!vehicle) { sendError(res, 404, "NOT_FOUND", "Vehicle not found."); return; }
    res.json(vehicle.toJSON());
  } catch (error) {
    if ((error as { code?: number }).code === 11000) { sendError(res, 409, "CONFLICT", "Registration is already in use."); return; }
    throw error;
  }
});
export default router;
