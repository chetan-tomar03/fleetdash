# FleetDash – Backend Integration Guide

This is the contract between the FleetDash frontend and the backend. The TypeScript types in
`src/types/` are the source of truth; this document explains them. If you use TypeScript on the
server, copy `src/types/*.ts` (they have no dependencies except `lucide-react` in `dashboard.ts`
for one UI-only type) and type your Socket.io server with `ServerToClientEvents` / `ClientToServerEvents`
from `src/types/socket.ts`.

| Shared type file | Contents |
|---|---|
| `src/types/alert.ts` | `GeofenceAlert`, `AlertStatus`, `AlertSeverity`, `BreachType`, `AlertVehicle` |
| `src/types/geofence.ts` | `Geofence`, `GeofenceInput`, `GeofenceShape`, `GeofenceRule`, `GeofenceChange`, `LatLng` |
| `src/types/api.ts` | `ApiErrorBody`, `ApiErrorCode`, `ListResponse<T>`, `AlertListQuery`, `SessionUser`, `UserRole` |
| `src/types/socket.ts` | `ServerToClientEvents`, `ClientToServerEvents`, `SubscribeRequest`, `SubscribeAck` |
| `src/types/dashboard.ts` | `DashboardSummary`, `StatDto` (+ UI-only types) |

## 1. Switching from mock to real backend

No component changes are needed. Set environment variables and rebuild:

```
VITE_USE_MOCK=false
VITE_SOCKET_URL=https://your-host          # Socket.io server
VITE_API_URL=https://your-host/api         # REST base URL, no trailing slash
VITE_API_TIMEOUT_MS=10000                  # optional
```

With `VITE_USE_MOCK=false` the app uses `services/httpApi.ts` and `services/socketService.ts`.
All mock code lives in `src/mock/` (plus `lib/mockFleet.ts`, `hooks/useMockTelemetry.ts`,
`hooks/useMockRealtime.ts`) and is loaded with dynamic `import()`, so it is not requested at runtime
when mock is off.

CORS / cookies: requests use `credentials: 'include'` and the socket uses `withCredentials: true`.
The server must send `Access-Control-Allow-Origin: <exact frontend origin>` (not `*`) and
`Access-Control-Allow-Credentials: true` for both Express and Socket.io (`cors: { origin, credentials: true }`).

## 2. Authentication (assumption – please confirm)

The frontend assumes a **session cookie**. It never stores tokens. It calls `GET /auth/me` on start-up:
`200` → user is signed in; `401` → the app shows "Could not load your session". A login screen is not part
of this frontend yet. If you prefer JWT bearer tokens, the only file to change is
`src/services/httpClient.ts` (add an `Authorization` header) and `socketService.ts` (`auth: { token }`).

Roles: `admin` and `user`. The UI hides what a role cannot do, **but the server must enforce it** (return `403 FORBIDDEN`).

| Action | `admin` | `user` |
|---|---|---|
| View map, alerts, geofences, vehicles | ✔ | ✔ |
| Acknowledge alert | ✔ | ✔ |
| Resolve alert | ✔ | ✘ (403) |
| Create / edit / delete geofence | ✔ | ✘ (403) |

## 3. REST API

Base URL = `VITE_API_URL`. All bodies are JSON (`Content-Type: application/json`). All timestamps are ISO 8601 UTC strings.

### Error format (every non-2xx response)

```json
{ "error": { "code": "VALIDATION_FAILED", "message": "Please fix the highlighted fields.",
             "fieldErrors": { "name": "Enter a name.", "shape.radiusMeters": "Radius must be between 50 and 100000 meters." } } }
```

| HTTP | `code` | When |
|---|---|---|
| 400 | `BAD_REQUEST` | malformed JSON / query |
| 401 | `UNAUTHENTICATED` | no valid session |
| 403 | `FORBIDDEN` | role not allowed |
| 404 | `NOT_FOUND` | unknown id |
| 409 | `CONFLICT` | e.g. alert already resolved |
| 422 | `VALIDATION_FAILED` | invalid body; include `fieldErrors` |
| 503 | `UNAVAILABLE` | temporarily down |
| 500 | `INTERNAL` | anything else |

`message` is shown to the user as-is, so keep it friendly. `fieldErrors` keys are listed in section 3.3.

### Endpoints

| # | Method & path | Auth | Request | Success response |
|---|---|---|---|---|
| 1 | `GET /auth/me` | any | – | `200 SessionUser` |
| 2 | `GET /dashboard/summary` | any | – | `200 DashboardSummary` |
| 3 | `GET /geofences` | any | – | `200 { items: Geofence[], nextCursor: null }` |
| 4 | `POST /geofences` | admin | `GeofenceInput` | `201 Geofence` |
| 5 | `PUT /geofences/:id` | admin | `GeofenceInput` (full replace) | `200 Geofence` |
| 6 | `DELETE /geofences/:id` | admin | – | `204` no body |
| 7 | `GET /alerts` | any | query: `status?`, `severity?`, `limit?` (default 100, max 500), `cursor?` | `200 { items: GeofenceAlert[], nextCursor: string \| null }` newest first |
| 8 | `POST /alerts/:id/acknowledge` | any | – | `200 GeofenceAlert` (status `acknowledged`) |
| 9 | `POST /alerts/:id/resolve` | admin | – | `200 GeofenceAlert` (status `resolved`) |

Notes
* The frontend calls `GET /alerts?limit=500` on start-up and after every socket reconnect (Socket.io does not replay missed events).
* `GET /geofences` is wrapped in `ListResponse` for consistency; send `nextCursor: null`.
* Acknowledge on an `acknowledged` alert should be idempotent (`200`); resolve on a `resolved` alert may return `200` or `409`.
* After any change, the server **must also emit the socket event** in section 4 so other open browsers update.
* Server sets `acknowledgedBy` / `resolvedBy` from the session user's `name`.

### 3.1 Sample `GeofenceInput` (POST/PUT body)

```json
{ "name": "Electronic City Restricted", "rule": "stay-outside", "severity": "critical", "enabled": true,
  "shape": { "kind": "circle", "center": { "lat": 12.845, "lng": 77.665 }, "radiusMeters": 3500 } }
```
Polygon: `"shape": { "kind": "polygon", "vertices": [ {"lat":13.09,"lng":77.57}, {"lat":13.09,"lng":77.63}, {"lat":13.04,"lng":77.64} ] }` (not closed).

### 3.2 Sample `GeofenceAlert`

```json
{ "id": "al-91", "geofenceId": "gf-electronic-city", "zoneName": "Electronic City Restricted",
  "breachType": "entry", "severity": "critical", "status": "active",
  "vehicle": { "id": 12, "name": "Truck-12", "plate": "KA 22 CD 4410", "driver": "Rakesh" },
  "lat": 12.8461, "lng": 77.6644, "speedKmh": 42,
  "occurredAt": "2026-11-13T09:41:07.000Z",
  "acknowledgedAt": null, "acknowledgedBy": null, "resolvedAt": null, "resolvedBy": null }
```
`vehicle` is a **snapshot** taken when the breach happened. `name` must be `Truck-<id>` to match the map labels.
`breachType`: `exit` for a `stay-inside` zone, `entry` for a `stay-outside` zone.

### 3.3 Validation rules (frontend validates first; server must repeat them)

| `fieldErrors` key | Rule |
|---|---|
| `name` | required after trimming, max 60 chars |
| `shape.center` | circle: lat in [-90, 90], lng in [-180, 180] |
| `shape.radiusMeters` | circle: 50 – 100 000 |
| `shape.vertices` | polygon: 3 – 100 points, each valid lat/lng |

### 3.4 `GET /dashboard/summary`

Returns `DashboardSummary`: `stats` (4 items with ids `total-vehicles`, `active-drivers`, `on-route`, `maintenance-due`,
each `{ id, value, delta, deltaDirection, deltaTone, series[] }`), `performance`, `recentVehicles`, `recentTrips`.
Labels, icons and colors are frontend config. The frontend refreshes it every 30 s.

## 4. Socket.io events

Connect to `VITE_SOCKET_URL` with **WebSocket transport only** (`transports: ['websocket']`), so no sticky sessions are required.
Reconnection is automatic (1 s → 5 s backoff, unlimited).

| Event | Direction | Payload | Ack | Behavior |
|---|---|---|---|---|
| `subscribe` | client → server | `SubscribeRequest` `{ channels: ('telemetry'\|'alerts'\|'geofences')[] }` | **required**: `SubscribeAck` `{ ok, serverTime, error? }` | Sent after **every** connect/reconnect. Server should join the socket to the requested rooms. The client waits 5 s for the ack, then shows an error toast. |
| `telemetry:frame` | server → client | binary `ArrayBuffer` (section 5) | none | Send at ~10 Hz (any rate works). Only to sockets subscribed to `telemetry`. |
| `geofence:alert` | server → client | `GeofenceAlert` (status `active`) | none | A **new** breach. Shows a toast, list entry and a pulsing ring on the map. |
| `geofence:alert:updated` | server → client | `GeofenceAlert` | none | Any status change (acknowledged / resolved, including auto-resolve with `resolvedBy: "system"`). Replaces the alert with the same `id`. |
| `geofence:changed` | server → client | `GeofenceChange`: `{action:'created'\|'updated', geofence}` or `{action:'deleted', id}` | none | Keeps other admins' zone lists in sync. |

Rules for the geofence engine (server side – the frontend never detects breaches itself):
* Emit `geofence:alert` once on the transition from compliant → violating. Do not re-emit while the vehicle stays in violation.
* Do not create a new alert for the same vehicle + zone while one is still unresolved (the mock engine does this too).
* Do not alert for the very first position you ever see of a vehicle (the mock engine only records its starting state).
* Disabled zones (`enabled: false`) must not create alerts.
* Alert ids are unique strings. The client treats an id it already knows as an update (safe to re-send).

## 5. Binary position frame (`telemetry:frame`)

One Socket.io binary attachment = one `ArrayBuffer` made of **N records of exactly 16 bytes**, **little-endian**, no header, no padding:

| Byte offset | Type | Field | Notes |
|---|---|---|---|
| 0 – 3 | `uint32` | `id` | vehicle id (matches `AlertVehicle.id`) |
| 4 – 7 | `float32` | `lat` | degrees, WGS84 |
| 8 – 11 | `float32` | `lng` | degrees, WGS84 |
| 12 – 15 | `float32` | `speed` | km/h; `<= 2` is shown as **Idle** |

* `byteLength` must be a multiple of 16, otherwise the client drops the frame and increments "Dropped frames".
* A frame may contain **any subset** of vehicles (deltas are fine); a vehicle keeps its last position until updated.
  Send the full fleet once right after `subscribe` so the map fills immediately.
* Order inside a frame does not matter. Duplicate ids in one frame: the last one wins.
* Float32 precision is ≈ 1 m for these coordinates, which is fine for display.
* Max recommended size: 64 KB per frame (≈ 4 000 vehicles). 3 000 vehicles = 48 000 bytes.
* The `ArrayBuffer` must start at byte offset 0 of its own buffer (Socket.io does this for you).

Node.js example:

```js
const buf = Buffer.alloc(vehicles.length * 16);
vehicles.forEach((v, i) => {
  const o = i * 16;
  buf.writeUInt32LE(v.id, o);
  buf.writeFloatLE(v.lat, o + 4);
  buf.writeFloatLE(v.lng, o + 8);
  buf.writeFloatLE(v.speedKmh, o + 12);
});
io.to('telemetry').volatile.emit('telemetry:frame', buf); // volatile: drop if the client is slow
```

## 6. Backend responsibilities checklist

- [ ] Session auth + `GET /auth/me`, role enforcement (403)
- [ ] Endpoints 1–9 with the exact JSON shapes and error format
- [ ] Persist geofences and alerts (alert history must survive restarts)
- [ ] Geofence engine: point-in-circle / point-in-polygon on incoming GPS data, with the rules in section 4
- [ ] Socket.io server: `subscribe` ack, rooms, the four server → client events
- [ ] Binary frame encoder (section 5), full snapshot after subscribe
- [ ] Emit `geofence:alert:updated` after acknowledge/resolve and `geofence:changed` after zone edits
- [ ] CORS with credentials for the frontend origin
- [ ] Optional: auto-resolve alerts when a vehicle returns to compliance (`resolvedBy: "system"`)

## 7. How to test your backend against the frontend

1. Set the three env vars from section 1 and run `npm run dev`.
2. Top-right badge shows **Live** when the socket is connected; **Settings** shows the active URLs.
3. Expected: vehicles appear on the map, "Frames / sec" > 0 and "Dropped frames" stays 0 in the map stats box.
4. Emit a `geofence:alert` → toast + red pulsing ring + entry in **Live Tracking** and **Alerts**.
5. Click **Acknowledge** → `POST /alerts/:id/acknowledge` is called and the ring turns amber.
