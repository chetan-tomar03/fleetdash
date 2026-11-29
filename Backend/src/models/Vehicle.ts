import mongoose, { Schema, type Document } from "mongoose";

export interface IVehicle extends Document {
  vehicleId: number;
  name: string;
  registration: string;
  driver: string | null;
  status: "active" | "maintenance" | "inactive";
  latitude: number | null;
  longitude: number | null;
  speedKmh: number | null;
  lastUpdatedAt: Date | null;
}

const VehicleSchema = new Schema<IVehicle>({
  vehicleId: { type: Number, required: true, unique: true, min: 1, max: 10 },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  registration: { type: String, required: true, unique: true, trim: true, maxlength: 20 },
  driver: { type: String, default: null, trim: true, maxlength: 80 },
  status: { type: String, enum: ["active", "maintenance", "inactive"], default: "active" },
  latitude: { type: Number, default: null, min: -90, max: 90 },
  longitude: { type: Number, default: null, min: -180, max: 180 },
  speedKmh: { type: Number, default: null, min: 0, max: 300 },
  lastUpdatedAt: { type: Date, default: null },
}, { timestamps: true });

VehicleSchema.set("toJSON", { transform: (_doc, ret: any) => { ret.id = ret.vehicleId; delete ret._id; delete ret.__v; return ret; } });
export default mongoose.model<IVehicle>("Vehicle", VehicleSchema);
