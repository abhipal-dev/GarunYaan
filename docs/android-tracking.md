# GarunYaan Android tracking

## Local test

From backend run `npm run dev`. For a USB phone run `adb -d reverse tcp:4000 tcp:4000` and, for Metro, `adb -d reverse tcp:8081 tcp:8081`. Use -e instead of -d for a single emulator. From mobile/main-app run `npm start` and install the debug app on the chosen device. On the owner account add a vehicle and generate its pairing code. On the tracker enter that code, grant precise location and press Start. Select the vehicle on Home on the viewing device. Check History after two moving fixes. Stop tracking after testing.

The Android app reads SERVER_ORIGIN from mobile/android/src/main/java/com/garunyaan/beacon/Beacon.kt for both React Native and native uploads. Replace the local URL with the deployed HTTPS origin and rebuild. The JS client derives WSS from HTTPS. Keep device credentials separate from fleet account credentials.

## Upload

Android requests GPS updates every 10 seconds while tracking. Actual timing depends on signal and Android scheduling. The foreground service queues fixes before upload and retries pending data. POST /v1/telemetry/batch with Authorization Bearer using the paired device token. Example with illustrative IDs and time, replace them with current device values.

```json
{
  "vehicleId": "veh_example",
  "deviceId": "phone_example",
  "points": [{
    "clientPointId": "fix-001",
    "vehicleId": "veh_example",
    "deviceId": "phone_example",
    "recordedAt": "2026-12-17T10:30:00.000Z",
    "lat": 27.1767, "lng": 78.0081, "accuracyM": 6,
    "speedKmh": 36.4, "hasSpeed": true, "speedAccuracyKmh": 1.8,
    "heading": 90, "hasHeading": true, "headingAccuracyDeg": 5,
    "altitudeM": 171, "verticalAccuracyM": 8,
    "motionState": "unknown", "batteryPct": 82,
    "isCharging": false, "powerSave": false, "isMock": false
  }]
}
```

Send 1–200 points with matching IDs. Preserve clientPointId across retries. Check acknowledged and rejectedIds per point. The server filters (0,0), accuracy worse than 100 m, times over 30 seconds ahead and same-device jumps above 220 km/h. Heading is travel bearing clockwise from north. False availability flags mean unknown even when the numeric field is zero.

## Reading and storage

The server assigns receivedAt in UTC on ingestion. recordedAt is GPS capture time and drives ordering and live lastSeenAt. A delayed upload may have a much later receipt time. Older records may lack receivedAt. The local backend saves snapshots in PGlite. Only the newest 2,000 fixes per vehicle are retained, about 5 h 33 min at 10-second intervals. For longer history move points to an indexed table keyed by vehicle, device and clientPointId with a vehicle/time index and explicit retention.

Use the fleet account token for GET /v1/vehicles/live and GET /v1/vehicles/{vehicleId}/route. Send that token as the first frame on /ws/live. vehicle_update moves the marker. The selected vehicle reloads history on new fixes and after 30 seconds without a change to include delayed batches. MapLibre uses [longitude, latitude]. Lines connect consecutive recorded samples, with breaks for device changes, simulated/real transitions and gaps over 60 seconds. Isolated fixes appear in History. These lines do not infer streets travelled between samples.

## Web incremental updates

The web map and reports request GET /v1/vehicles/live?cursor=start or GET /v1/vehicles/{vehicleId}/route?cursor=start for the relevant dataset. Save the returned cursor separately for each resource. Send it on the next poll. Requests without a cursor retain the original full-response API for mobile clients.

- reset=true replaces the local dataset. This happens on first load, session change, server restart or cursor eviction.
- reset=false merges vehicles by vehicleId and points by the pair [deviceId, clientPointId]. Apply removed keys first. Route removal keys are JSON-encoded pairs. Sort route points by recordedAt after merging late uploads.
- A visible web page checks every five seconds and resumes when visible or online. The fleet also consumes WebSocket updates. A lost response can be retried with the last successful cursor.
- Cursors use a bounded process-local cache of 512 fleet and 128 route baselines. The server compares current rows in memory. This reduces network transfers but still scans the requested dataset. For multiple backend replicas use shared versioned storage or sticky sessions to avoid frequent resets.
