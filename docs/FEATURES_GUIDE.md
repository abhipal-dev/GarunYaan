# GarunYaan Platform — Features & User Guide

This guide explains how every major module in GarunYaan works, how the pieces connect between the Web Portal and Backend API, and where the code lives.

---

## 1. Account Hierarchy & Licensing
- **Root (`/root`):** Platform owner. Creates Admin partners (`maxUsers`, `maxVehicles`), manages fleet users, assigns/moves trackers, edits multi-language keys (`en`, `hi`, `ar`), and monitors platform-wide analytics.
- **Admin (`/admin`):** Regional or partner operator. Creates sub-users within `maxUsers`, allocates vehicle licenses from `maxVehicles`, and passes only permissions they themselves hold.
- **Fleet (`/fleet`):** Fleet operator. Manages licensed trackers, pairs driver phones via 6-digit Beacon codes, views live GPS locations, reports, settings, and icons.

---

## 2. Live Map & Smooth Tracker Animations (`LiveFleetMap.tsx`)
- **Single Selected Tracker Focus:** Selecting a tracker row in the Home table highlights that row (accent bar on the left), fetches **today's route points only** (`from` = start of today), and displays its 2D PNG icon on **OSM Color** by default. When no tracker is selected or no GPS fix exists yet, the map shows a clear prompt.
- **Minimal Icon-Only Map Controls:** The top-left icon button toggles **Panning Mode (Follow / Free pan)**, **Today's Route Line**, and **Map Color** (`OSM Color`, `Streets HD`, `Muted`, `Dark`).
- **Smooth Coordinate & Heading Interpolation:**
  - New GPS coordinates animate smoothly over **850 ms** via `requestAnimationFrame` (`cubic ease-out`) rather than teleporting.
  - Heading rotation uses shortest-angle calculation so wrapping across `355° → 5°` turns clockwise smoothly.
  - Active moving vehicles show a subtle pulse ring (automatically disabled if **Reduce motion** is enabled in Settings).
- **Places & Zones (`MapOverlaysDrawer.tsx`):**
  - Click **Places & Zones** in the map toolbar to create or manage **Landmark Pins** (Warehouses, Fuel Stations, Tolls, Offices) and **Circular Geofences** (`50 m` – `50,000 m`).
  - Landmarks and geofence polygons render on MapLibre whenever **Show landmark pins on map** is enabled in **Settings → Map Settings**.
  - When a paired tracker sends GPS points (`POST /v1/telemetry/batch`), the backend checks Haversine distance against all fleet geofences and logs **Geofence entered** / **Geofence exited** events to the Audit Log.
- **Shareable 24-Hour Live Tracking Link:**
  - Click **Share live link** on any selected tracker to create a 24-hour public link (`/track/<token>`) and copy it straight to your clipboard. Recipients can watch live speed, status, and map location without logging in.

---

## 2B. Full-Page History & Trip/Stop Packets Module (`HistorySection.tsx`, `shared/tripPackets.ts`)
Clicking **History** on any selected tracker on the Home page opens the full-page History workspace (`#history?vehicle=...`), leaving the sidebar compact:
- **Tracker Switcher & Date/Time Filters:** Defaults to **Today** (`00:00` → `23:59`) with presets (`Today`, `Yesterday`, `7 Days`, `Custom Date & Time`), **Switch tracker** (`CommonTrackersTable`), and configurable **Minimum Stop Duration** (`1m`, `2m`, `5m`, `10m`).
- **Trip & Stop Packet Segmentation Engine (`buildTripPackets`):**
  - Groups continuous movement (ignoring short signal stops under `minStopSec`) into **Trip Packets** (`Trip #1`, duration, distance km/mi, avg & max speed, start/end landmarks).
  - Groups stationary stays `>= minStopSec` into **Stop Packets** (`Stop #1`, duration, battery %, landmark match + on-demand OSM Nominatim street address lookup).
  - Inserts **Offline / Gap Packets** when GPS silence exceeds `10 min`.
- **Left Multi-Tab Inspector (`Info`, `Trips`, `Events`, `Charts`, `Logs`):** Click any Trip or Stop packet, Event, or Waypoint to focus and highlight it on the right-side map.
- **Right Full-Height Map & Playback Controller:** Plays back historical points (`1x` / `2x` / `5x` / `10x`) with timeline scrubbing, step-by-step controls, numbered Stop (`P1`, `P2`) pins, and smooth 2D vehicle movement.

---

## 3. Icon Manager (`IconManagerSection.tsx` & `shared/icons.ts`)
- Built-in **2D PNG assets** (`web/public/images/icons/*.png` + `car-blue.png`, `car-green.png`, `car-grey.png`) organized into 4 categories: `Trackers`, `Landmarks`, `Geofences`, and `Alerts`.
- **Upload Custom 2D Icons:** Supports PNG, JPG, or WebP uploads (`<= 85 KB`), stored in backend `iconStore.ts` and persisted via `localDatabase.ts`.
- **Assign to Tracker:**
  - Assign per tracker from the **Add/Edit Tracker** form (`TrackerForm.tsx`),
  - Assign via the **Assign** action in the Icon Manager table (opens a modal with `CommonTrackersTable`), or
  - Bulk-assign multiple trackers from **Tracker Management** checkboxes → **Assign Icon**.
- Assigned icons appear immediately in all **Tracker Tables** and as heading-rotated 2D markers on the **Live Map**.

---

## 4. Common Table System (`DataTable.tsx` & `CommonTrackersTable.tsx`)
- **Feature-Key Activation (`features` prop):** Components activate only the tools they need using feature keys: `'search'`, `'columns'`, `'export'`, `'refresh'`, `'pagination'`, `'sort'`, `'selection'`.
- **250 ms Debounced Search (`useDebouncedValue.ts`):** Every table search input (`DataTable` and `LanguageEditorSection`) debounces filtering by `250 ms` while keeping typing responsive.
- **CommonTrackersTable (`CommonTrackersTable.tsx`):** Reusable tracker table shared by Tracker Management, Fleet Portal, Reports (`RouteReport.tsx`), and the Icon Manager Assign modal.
- **Full-Viewport Responsive Height (`portal.css`):** `.portal-table` expands cleanly down to the bottom of the screen while keeping a fixed `min-height` (`360px` / `420px` on management pages; `550px` under `870px` mobile) so pagination footers always fit inside the viewport.

---

## 5. Full-Page Multi-Tab Settings (`SettingsPageSection.tsx`)
Replaced the modal dialog with a dedicated `#settings` page featuring 5 tabs:
1. **Account & Profile:** Update Full Name, Fleet Name, Country & Phone (`PATCH /v1/auth/me`), and Password (`POST /v1/auth/change-password`).
2. **Appearance & UI:** Theme (`System / Light / Dark`), Accent Colour + custom color picker (dynamically inherited by `--accent` and `--primary`), Density, Text Size, Reduce Motion, and RTL.
3. **Map Settings:** Map tile theme (`Auto / Day / Night`), Default zoom (`10–15`), Auto-follow toggle, Tracker badges toggle, and Landmark pins toggle.
4. **Units & Measurement:** Speed (`km/h` / `mph`), Distance (`km` / `mi`), Coordinate format (`DD` / `DMS`), Date & Time formats, and Console Language (`root`).
5. **Workspace & Defaults:** Default post-login page (`map`, `trackers`, `users`) and Reset Preferences.

---

## 6. Account Summary & Audit Log (`OverviewSection.tsx`)
- **85%+ Quota & Renewal Warning Banner:** Alerts Admins when account expiry is within 14 days (or expired) or vehicle license usage reaches `>= 85%`.
- **Fleet Utilization Bars:** Color-codes fleets in amber (`--warning`) at `>= 85%` and red (`--danger`) at `100%`.
- **Live Connectivity Card:** Groups trackers by live telemetry age (`Online < 5 min`, `Idle < 24h`, `Offline / Stale >= 24h or never`) with clickable links into Tracker Management.
- **Recent Activity Card:** Displays the latest 8 events recorded by `auditStore.ts` (`GET /v1/audit-logs`).
