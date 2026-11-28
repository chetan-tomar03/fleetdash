# FleetDash – Frontend

React 18 + TypeScript (strict) + Vite. Real-time fleet map drawn on a Canvas, geofence overlays, live breach alerts.
Runs fully on **mock data** today and switches to the real backend with environment variables only.

## Run

```bash
npm install
npm run dev        # http://localhost:5173, mock mode (see .env.development)
npm run build      # type-check + production build
npm run lint
```

## Environment variables

| Variable | Default | Meaning |
|---|---|---|
| `VITE_USE_MOCK` | `true` | `false` = use the real backend |
| `VITE_SOCKET_URL` | `http://localhost:5000` | Socket.io server |
| `VITE_API_URL` | `http://localhost:5000/api` | REST base URL |
| `VITE_API_TIMEOUT_MS` | `10000` | REST timeout |
| `VITE_MOCK_VEHICLE_COUNT` | `3000` | mock fleet size |
| `VITE_MOCK_HZ` | `10` | mock frames per second |

See `.env.production.example`. Backend developers: read **BACKEND_INTEGRATION.md**.

## Screens

| Screen | Who | What |
|---|---|---|
| Dashboard | all | KPIs, live map card (click to enlarge), recent vehicles/trips |
| Live Tracking | all | Large map + live list of open alerts |
| Vehicles | all | Searchable list of latest positions; click a row to find it on the map |
| Alerts | all | Table with status tabs, severity filter, search, Locate / Acknowledge / Resolve |
| Geofences | admin edits, user views | Draw circle or polygon zones on the map, enable/disable, edit, delete |
| Settings | all | Account, connection info; in mock mode, switch Admin / Operator |

The top-bar search box opens the Vehicles page with the query. The bell shows the number of active alerts.

## Map controls

Drag to pan · buttons (or `+` / `-` keys) to zoom · `Ctrl`/`⌘` + scroll to zoom (plain scroll on full-page maps) · `0` or the target button to fit all vehicles ·
click a vehicle for details · layers button toggles geofences · arrow keys pan when the map is focused.
Red pulsing ring = active breach, amber ring = acknowledged.

## Folder map

```
src/
  types/        shared contracts (alert, geofence, api, socket, telemetry, dashboard)
  config/       env, constants, dashboard UI config
  store/        plain stores: telemetry (typed arrays), alerts, geofences, toasts, session, connection, map focus
  services/     httpClient + httpApi (REST), socketService (Socket.io), api.ts (mock/real switch), alert/geofence/session services
  mock/         everything fake: mock REST API, in-memory server, alert engine, sample data (loaded lazily)
  canvas/       viewport math + draw layers (geofences, vehicles, breaches) + MapRenderer
  hooks/        useMapCanvas (the RAF loop), useTelemetrySocket, useBootstrap, ...
  components/   map/, alerts/, geofences/, layout/, dashboard/
  pages/        one file per screen, router/ = tiny hash router
```

## How real-time works (end to end)

```
Socket.io 'geofence:alert' ─► services/socketService ─► storeHandlers.onAlert ─► alertStore ─┬► toast
(mock: mockServer/alertEngine ─┘ same handlers)                                              ├► alert lists / bell / sidebar count
                                                                                            └► map ring (read every frame)
Socket.io 'telemetry:frame' (ArrayBuffer) ─► telemetryStore (typed arrays, no React) ─► canvas RAF loop
```

## Performance notes

* **One** `requestAnimationFrame` loop (`useMapCanvas`); it paints only when positions, camera, alerts or zones changed, or while a pulse animates. It is cancelled on unmount.
* Vehicles are culled to the viewport, projected into reusable typed arrays, and drawn in **one path per color** (no per-vehicle draw calls, no allocations per frame).
* The canvas is sized by `devicePixelRatio` (capped at 2) and is transparent, so the existing grid background is unchanged.
* Telemetry never enters React state. Only 1 Hz stats, connection status and alert changes re-render components, and each component subscribes to one store slice.
* The map stats box shows `Canvas FPS · draw ms` and `In view` so 60 FPS can be checked live.
* `prefers-reduced-motion` turns the pulse animation off.

## Mock mode behavior

3 000 simulated vehicles move at 10 Hz in the binary format. A mock "server" holds 5 zones and 8 historic alerts; an alert engine
watches vehicles 1–40 and raises a breach about every 6 s when one crosses a zone boundary. REST calls have simulated latency, and
role checks behave like the real backend (an Operator gets 403 on Resolve and on zone edits).

## Known limits

* The map is a plain canvas (grid + zones + vehicles), no street tiles.
* No login screen; the backend session decides who the user is.
* Trips, Reports, Maintenance and Drivers are shown as "Soon" in the sidebar.
