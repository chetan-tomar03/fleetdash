import mongoose, { Schema, Document } from "mongoose";

export interface IGeofence extends Document {
  name: string;
  rule: "stay-inside" | "stay-outside";
  severity: "warning" | "critical";
  shape: {
    kind: "circle" | "polygon";
    center?: { lat: number; lng: number };
    radiusMeters?: number;
    vertices?: { lat: number; lng: number }[];
  };
  enabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const LatLngSchema = new Schema(
  {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
  },
  { _id: false }
);

const GeofenceSchema = new Schema<IGeofence>(
  {
    name: { type: String, required: true, maxlength: 60, trim: true },
    rule: { type: String, enum: ["stay-inside", "stay-outside"], required: true },
    severity: { type: String, enum: ["warning", "critical"], required: true },
    shape: {
      kind: { type: String, enum: ["circle", "polygon"], required: true },
      center: {
        type: LatLngSchema,
        required: false,
      },
      radiusMeters: { type: Number, required: false },
      vertices: {
        type: [LatLngSchema],
        default: undefined,
      },
    },
    enabled: { type: Boolean, default: true },
  },
  { timestamps: true }
);

GeofenceSchema.set("toJSON", {
  transform: (_doc: any, ret: any) => {
    ret.id = String(ret._id);
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model<IGeofence>("Geofence", GeofenceSchema);
