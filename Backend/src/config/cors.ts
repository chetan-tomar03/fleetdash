import type { CorsOptions } from "cors";

export function getAllowedOrigins(): string[] {
  const raw = process.env.CLIENT_URL || "http://localhost:5173";
  return raw
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);
}

export const corsOrigin: CorsOptions["origin"] = (origin, callback) => {
  const allowed = getAllowedOrigins();
  if (!origin) {
    callback(null, allowed[0]);
    return;
  }
  const normalized = origin.replace(/\/+$/, "");
  if (allowed.includes(normalized)) {
    callback(null, origin);
    return;
  }
  callback(new Error(`Origin ${origin} not allowed by CORS`));
};
