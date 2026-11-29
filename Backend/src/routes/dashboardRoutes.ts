import { Router, type Request, type Response } from "express";
import Alert from "../models/Alert";
import { requireAuth } from "../middleware/auth";
import { fleetSimulator } from "../services/fleetSimulator";
import type { DashboardSummary } from "../types/contracts";

const router = Router();

router.get("/summary", requireAuth, async (_req: Request, res: Response) => {
  const [activeAlerts, unresolvedAlerts, totalAlerts] = await Promise.all([
    Alert.countDocuments({ status: "active" }),
    Alert.countDocuments({ status: { $in: ["active", "acknowledged"] } }),
    Alert.countDocuments(),
  ]);

  const snapshot = fleetSimulator.getDashboardSnapshot();
  const activePct = Math.round(
    (snapshot.movingCount / Math.max(1, snapshot.totalVehicles)) * 100
  );

  const totalTrips = Math.max(96, snapshot.movingCount + totalAlerts);
  const delayedPct = Math.min(25, Math.max(5, Math.round((unresolvedAlerts / Math.max(1, totalTrips)) * 100) + 8));
  const cancelledPct = 4;
  const onTimePct = Math.max(0, 100 - delayedPct - cancelledPct);

  const summary: DashboardSummary = {
    stats: [
      {
        id: "total-vehicles",
        value: snapshot.totalVehicles,
        delta: "+12 this week",
        deltaDirection: "up",
        deltaTone: "success",
        series: snapshot.totalSeries,
      },
      {
        id: "active-drivers",
        value: snapshot.activeDrivers,
        delta: "+18 today",
        deltaDirection: "up",
        deltaTone: "success",
        series: snapshot.driverSeries,
      },
      {
        id: "on-route",
        value: snapshot.movingCount,
        delta: `${activePct}% active`,
        deltaDirection: "up",
        deltaTone: "success",
        series: snapshot.onRouteSeries,
      },
      {
        id: "maintenance-due",
        value: unresolvedAlerts,
        delta: `${activeAlerts} active alerts`,
        deltaDirection: activeAlerts > 0 ? "up" : "down",
        deltaTone: activeAlerts > 0 ? "error" : "success",
        series: [
          Math.max(0, unresolvedAlerts - 2),
          Math.max(0, unresolvedAlerts - 1),
          unresolvedAlerts + 1,
          unresolvedAlerts,
          Math.max(0, unresolvedAlerts - 1),
          unresolvedAlerts + 2,
          unresolvedAlerts + 1,
          unresolvedAlerts,
          Math.max(0, unresolvedAlerts - 1),
          unresolvedAlerts,
        ],
      },
    ],
    performance: {
      onTime: onTimePct,
      delayed: delayedPct,
      cancelled: cancelledPct,
      totalTrips,
    },
    recentVehicles: snapshot.recentVehicles,
    recentTrips: snapshot.recentTrips,
  };

  res.status(200).json(summary);
});

export default router;
