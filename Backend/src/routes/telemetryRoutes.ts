
import { Router, Request, Response } from "express";
import { processTelemetry } from "../services/telemetryService";
import Vehicle from "../models/Vehicle";

const router = Router();

router.post("/", async (req: Request, res: Response) => {
  const key = process.env.TELEMETRY_INGEST_KEY;
  if (key ? req.header("x-telemetry-key") !== key : process.env.NODE_ENV === "production") {
    return res.status(401).json({ success: false, message: "Telemetry source is not authorized." });
  }
  const telemetry = req.body;

  if (
    telemetry === undefined ||
    telemetry === null ||
    typeof telemetry !== "object"
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid telemetry data",
    });
  }

  try {
    const readings = Array.isArray(telemetry) ? telemetry : [telemetry];
    for (const reading of readings) {
      const vehicleId = Number((reading as { vehicleId?: string }).vehicleId?.replace(/^Truck-/i, ""));
      if (!Number.isInteger(vehicleId) || !(await Vehicle.exists({ vehicleId }))) {
        return res.status(422).json({ success: false, message: "Telemetry references an unknown vehicle." });
      }
    }
    const result = await processTelemetry(telemetry);

    return res.status(202).json(result);
  } catch (error) {
    console.error("Telemetry worker error:", error);

    return res.status(500).json({
      success: false,
      message: "Telemetry processing failed",
    });
  }
});

export default router;
