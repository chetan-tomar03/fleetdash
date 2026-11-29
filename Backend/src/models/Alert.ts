import mongoose, { Schema, Document } from "mongoose";

export interface IAlert extends Document {
  geofenceId: string;
  zoneName: string;
  breachType: "exit" | "entry";
  severity: "warning" | "critical";
  status: "active" | "acknowledged" | "resolved";
  vehicle: {
    id: number;
    name: string;
    plate: string;
    driver: string | null;
  };
  lat: number;
  lng: number;
  speedKmh: number;
  occurredAt: Date;
  acknowledgedAt: Date | null;
  acknowledgedBy: string | null;
  resolvedAt: Date | null;
  resolvedBy: string | null;
}

const AlertSchema = new Schema<IAlert>(
  {
    geofenceId: { type: String, required: true },
    zoneName: { type: String, required: true },
    breachType: { type: String, enum: ["exit", "entry"], required: true },
    severity: { type: String, enum: ["warning", "critical"], required: true },
    status: { type: String, enum: ["active", "acknowledged", "resolved"], default: "active" },
    vehicle: {
      id: { type: Number, required: true },
      name: { type: String, required: true },
      plate: { type: String, required: true },
      driver: { type: String, default: null },
    },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    speedKmh: { type: Number, required: true },
    occurredAt: { type: Date, required: true },
    acknowledgedAt: { type: Date, default: null },
    acknowledgedBy: { type: String, default: null },
    resolvedAt: { type: Date, default: null },
    resolvedBy: { type: String, default: null },
  },
  { timestamps: false }
);

AlertSchema.index({ status: 1, occurredAt: -1 });
AlertSchema.index({ geofenceId: 1, "vehicle.id": 1, status: 1 });

AlertSchema.set("toJSON", {
  transform: (_doc: any, ret: any) => {
    ret.id = String(ret._id);
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model<IAlert>("Alert", AlertSchema);
