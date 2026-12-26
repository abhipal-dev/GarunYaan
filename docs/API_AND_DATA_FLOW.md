# GarunYaan — API & Data Flow Reference

## 1. Persistence Architecture (`backend/src/services/localDatabase.ts`)
GarunYaan persists its application state inside PGlite (`demo_state` JSONB snapshot) on every successful non-GET mutation. On server startup, it restores:
- `accounts` (`authStore.ts`): users, credentials, hierarchical licenses, registered vehicles
- `devices` (`devices.ts`): paired phone tokens & pairing codes
- `tracking` (`telemetryStore.ts`): latest live vehicle state and route point histories
- `icons` (`iconStore.ts`): custom uploaded 2D PNG/JPG icons
- `auditLogs` (`auditStore.ts`): up to 200 recent management/geofence events
- `overlays` (`mapOverlayStore.ts`): saved Landmark pins, Geofence zones, and active 24h Share links

---

## 2. Backend REST & WebSocket Endpoints

### Auth & Profile (`routes/auth.routes.ts`)
- `POST /v1/auth/signup` — Create standalone Fleet account
- `POST /v1/auth/login` — Sign in with username or mobile number (`gy` HttpOnly cookie + Bearer token)
- `POST /v1/auth/logout` — Revoke session
- `POST /v1/auth/reset-password` — Reset password using fleet/name/phone verification
- `GET /v1/auth/me` — Get current signed-in `AuthUser`
- `PATCH /v1/auth/me` — Update `fullName`, `fleetName`, `country`, `phone`, `speedUnit`, `mapRegion`
- `POST /v1/auth/change-password` — Change password with `currentPassword` + `newPassword`

### Users & Vehicles (`routes/licensing.routes.ts`)
- `GET /v1/root/overview` | `GET /v1/admin/overview` — Dashboard summaries
- `GET /v1/users`, `POST /v1/users`, `PATCH /v1/users/:userId`, `DELETE /v1/users` — Parent-scoped user CRUD + permission ceiling enforcement
- `PATCH /v1/licenses/:userId` — Update quotas (`maxUsers`, `maxVehicles`) and `status` (`active` / `suspended`)
- `GET /v1/vehicles`, `POST /v1/vehicles`, `PATCH /v1/vehicles/:vehicleId`, `POST /v1/vehicles/move`, `DELETE /v1/vehicles/:vehicleId` — Tracker CRUD (supports `iconId`)

### Icons (`routes/icons.routes.ts`)
- `GET /v1/icons` — List built-in 2D PNG icons + custom uploaded icons
- `POST /v1/icons` — Save custom icon (`name`, `category`, `color`, `imageUrl`)
- `PATCH /v1/icons/:iconId` — Edit custom icon metadata/image
- `DELETE /v1/icons/:iconId` — Remove custom icon (built-in icons protected)

### Landmarks, Geofences & Live Share (`routes/mapOverlay.routes.ts`)
- `GET /v1/landmarks`, `POST /v1/landmarks`, `DELETE /v1/landmarks/:id`
- `GET /v1/geofences`, `POST /v1/geofences`, `DELETE /v1/geofences/:id`
- `POST /v1/vehicles/:vehicleId/share` — Issue a 24h token for `/track/:token`
- `GET /v1/share/:token` — Public read-only live fix for an active share token

### Telemetry & Audit (`routes/telemetry.routes.ts`, `routes/audit.routes.ts`)
- `POST /v1/telemetry/batch` — Ingest batched GPS points, update route history, evaluate geofence crossings, broadcast WebSocket updates on `/ws/live`
- `GET /v1/vehicles/live` — Latest live snapshots for authorized trackers
- `GET /v1/vehicles/:vehicleId/route?from=<iso>&to=<iso>&cursor=<c>` — Historical waypoints with optional date/time window filtering (used by Home for today-only route fetch)
- `GET /v1/vehicles/:vehicleId/history?from=<iso>&to=<iso>&minStopSec=120&overspeedKmh=80` — Segmented Trip/Stop/Gap packets, Geofence/Overspeed/Device events, filtered waypoints, and KPI summary
- `GET /v1/audit-logs?limit=N` — Recent audit entries (Root sees all; Admin/Fleet see scoped actions)

---

## 3. Frontend Key Files (`web/src`)
| Area | File Path |
|---|---|
| Common Table & Feature Keys | `web/src/components/ui/DataTable.tsx` |
| Reusable Trackers Table | `web/src/components/CommonTrackersTable.tsx` |
| Debounce Hook | `web/src/lib/useDebouncedValue.ts` |
| Icon Library Hook & Markup | `web/src/lib/iconLibrary.ts` |
| Icon Manager Section | `web/src/components/IconManagerSection.tsx` |
| Multi-Tab Full-Page Settings | `web/src/components/SettingsPageSection.tsx` |
| Live Map, Playback & Share | `web/src/components/LiveFleetMap.tsx` |
| Landmarks & Geofences Drawer | `web/src/components/MapOverlaysDrawer.tsx` |
| Public Share Page | `web/src/app/track/[token]/page.tsx` |
| Portal Styling & Animations | `web/src/app/portal.css` |
