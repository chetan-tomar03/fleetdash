import type {
  AlertSeverity,
  GeofenceInput,
  GeofenceRule,
  GeofenceShape,
  LatLng,
  UserRole,
} from "../types/contracts";

export const MIN_RADIUS_METERS = 50;
export const MAX_RADIUS_METERS = 100_000;
export const MAX_VERTICES = 100;
export const MAX_NAME_LENGTH = 60;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isValidLatLng(point: unknown): point is LatLng {
  if (!isRecord(point)) return false;
  const { lat, lng } = point;
  return (
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
  );
}

export interface GeofenceValidationResult {
  fieldErrors: Record<string, string>;
  value?: GeofenceInput;
}

export function validateGeofenceInput(body: unknown): GeofenceValidationResult {
  const fieldErrors: Record<string, string> = {};

  if (!isRecord(body)) {
    return {
      fieldErrors: { body: "Request body must be a JSON object." },
    };
  }

  const rawName = typeof body.name === "string" ? body.name.trim() : "";
  if (rawName.length === 0) {
    fieldErrors.name = "Enter a name.";
  } else if (rawName.length > MAX_NAME_LENGTH) {
    fieldErrors.name = `Use at most ${MAX_NAME_LENGTH} characters.`;
  }

  const rule = body.rule;
  if (rule !== "stay-inside" && rule !== "stay-outside") {
    fieldErrors.rule = "Rule must be stay-inside or stay-outside.";
  }

  const severity = body.severity;
  if (severity !== "warning" && severity !== "critical") {
    fieldErrors.severity = "Severity must be warning or critical.";
  }

  let enabled = true;
  if (body.enabled !== undefined) {
    if (typeof body.enabled !== "boolean") {
      fieldErrors.enabled = "Enabled must be a boolean.";
    } else {
      enabled = body.enabled;
    }
  }

  const rawShape = body.shape;
  let normalizedShape: GeofenceShape | undefined;

  if (!isRecord(rawShape) || (rawShape.kind !== "circle" && rawShape.kind !== "polygon")) {
    fieldErrors.shape = "Shape kind must be circle or polygon.";
  } else if (rawShape.kind === "circle") {
    if (!isValidLatLng(rawShape.center)) {
      fieldErrors["shape.center"] = "Enter a valid latitude and longitude.";
    }
    const radius = rawShape.radiusMeters;
    if (
      typeof radius !== "number" ||
      !Number.isFinite(radius) ||
      radius < MIN_RADIUS_METERS ||
      radius > MAX_RADIUS_METERS
    ) {
      fieldErrors["shape.radiusMeters"] =
        `Radius must be between ${MIN_RADIUS_METERS} and ${MAX_RADIUS_METERS} meters.`;
    }
    if (isValidLatLng(rawShape.center) && typeof radius === "number" && Number.isFinite(radius)) {
      normalizedShape = {
        kind: "circle",
        center: { lat: rawShape.center.lat, lng: rawShape.center.lng },
        radiusMeters: radius,
      };
    }
  } else {
    const vertices = rawShape.vertices;
    if (!Array.isArray(vertices) || vertices.length < 3) {
      fieldErrors["shape.vertices"] =
        "A polygon needs at least 3 points. Click the map to add them.";
    } else if (vertices.length > MAX_VERTICES || !vertices.every(isValidLatLng)) {
      fieldErrors["shape.vertices"] = `Use up to ${MAX_VERTICES} valid points.`;
    } else {
      normalizedShape = {
        kind: "polygon",
        vertices: vertices.map((v) => ({ lat: v.lat, lng: v.lng })),
      };
    }
  }

  if (Object.keys(fieldErrors).length > 0 || !normalizedShape) {
    return { fieldErrors };
  }

  return {
    fieldErrors: {},
    value: {
      name: rawName,
      rule: rule as GeofenceRule,
      severity: severity as AlertSeverity,
      shape: normalizedShape,
      enabled,
    },
  };
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export function validateRegisterInput(body: unknown): {
  fieldErrors: Record<string, string>;
  value?: RegisterInput;
} {
  const fieldErrors: Record<string, string> = {};
  if (!isRecord(body)) {
    return { fieldErrors: { body: "Request body must be a JSON object." } };
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (name.length === 0) {
    fieldErrors.name = "Enter your name.";
  } else if (name.length > 80) {
    fieldErrors.name = "Name must be at most 80 characters.";
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    fieldErrors.email = "Enter a valid email address.";
  }

  const password = typeof body.password === "string" ? body.password : "";
  if (password.length < 6) {
    fieldErrors.password = "Password must be at least 6 characters.";
  }

  let role: UserRole = "user";
  if (body.role !== undefined) {
    if (body.role !== "admin" && body.role !== "user") {
      fieldErrors.role = "Role must be admin or user.";
    } else {
      role = body.role;
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors };
  }

  return {
    fieldErrors: {},
    value: { name, email, password, role },
  };
}

export interface LoginInput {
  email: string;
  password: string;
}

export function validateLoginInput(body: unknown): {
  fieldErrors: Record<string, string>;
  value?: LoginInput;
} {
  const fieldErrors: Record<string, string> = {};
  if (!isRecord(body)) {
    return { fieldErrors: { body: "Request body must be a JSON object." } };
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!email) {
    fieldErrors.email = "Enter your email address.";
  }

  const password = typeof body.password === "string" ? body.password : "";
  if (!password) {
    fieldErrors.password = "Enter your password.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors };
  }

  return {
    fieldErrors: {},
    value: { email, password },
  };
}
