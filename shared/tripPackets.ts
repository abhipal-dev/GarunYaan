import type {
  GeofenceZone,
  HistoryEvent,
  HistoryPacket,
  LandmarkPin,
  TelemetryPoint,
  VehicleHistorySummary,
} from './types.js';

export function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function nearestPlaceName(
  lat: number,
  lng: number,
  landmarks: LandmarkPin[],
  geofences: GeofenceZone[]
): string | undefined {
  let bestLabel: string | undefined;
  let bestDist = Infinity;

  for (const gf of geofences) {
    const d = haversineMeters(lat, lng, gf.lat, gf.lng);
    if (d <= gf.radiusM && d < bestDist) {
      bestDist = d;
      bestLabel = gf.name;
    }
  }
  if (bestLabel) return bestLabel;

  for (const lm of landmarks) {
    const d = haversineMeters(lat, lng, lm.lat, lm.lng);
    if (d <= 250 && d < bestDist) {
      bestDist = d;
      bestLabel = `Near ${lm.name}`;
    }
  }
  return bestLabel;
}

function isPointMoving(
  pt: TelemetryPoint,
  prev: TelemetryPoint | undefined,
  moveSpeedThresholdKmh = 3
): boolean {
  if (pt.hasSpeed !== false && Number.isFinite(pt.speedKmh)) {
    return pt.speedKmh > moveSpeedThresholdKmh;
  }
  if (!prev) return false;
  const dtSec = Math.max(1, (Date.parse(pt.recordedAt) - Date.parse(prev.recordedAt)) / 1000);
  const meters = haversineMeters(prev.lat, prev.lng, pt.lat, pt.lng);
  const impliedKmh = (meters / dtSec) * 3.6;
  return impliedKmh > moveSpeedThresholdKmh && meters > 15;
}

export interface PacketBuildOptions {
  minStopSec?: number;
  overspeedKmh?: number;
  gapSec?: number;
}

/**
 * Segments ordered telemetry waypoints into chronological Trip Packets,
 * Stop Packets, and offline Gap Packets, plus geofence/overspeed/alert events.
 */
export function buildTripPackets(
  rawPoints: TelemetryPoint[],
  landmarks: LandmarkPin[] = [],
  geofences: GeofenceZone[] = [],
  options: PacketBuildOptions = {}
): {
  packets: HistoryPacket[];
  events: HistoryEvent[];
  summary: VehicleHistorySummary;
} {
  const minStopSec = Math.max(30, options.minStopSec ?? 120);
  const overspeedKmh = Math.max(20, options.overspeedKmh ?? 80);
  const gapSec = Math.max(300, options.gapSec ?? 600);

  const points = [...rawPoints].sort(
    (a, b) => Date.parse(a.recordedAt) - Date.parse(b.recordedAt)
  );

  if (points.length === 0) {
    return {
      packets: [],
      events: [],
      summary: {
        totalDistanceKm: 0,
        driveDurationSec: 0,
        stopDurationSec: 0,
        gapDurationSec: 0,
        tripCount: 0,
        stopCount: 0,
        maxSpeedKmh: 0,
        avgMovingSpeedKmh: 0,
        pointCount: 0,
      },
    };
  }

  // 1. Scan historical events (geofences, overspeed, mock GPS, low battery)
  const events: HistoryEvent[] = [];
  const insideZones = new Set<string>();
  let lastOverspeedAt = 0;
  let lastLowBatteryAt = 0;
  let lastMockAt = 0;

  points.forEach((pt, idx) => {
    const ts = Date.parse(pt.recordedAt);
    for (const gf of geofences) {
      const dist = haversineMeters(pt.lat, pt.lng, gf.lat, gf.lng);
      const inside = dist <= gf.radiusM;
      const wasInside = insideZones.has(gf.id);
      if (inside && !wasInside) {
        insideZones.add(gf.id);
        if (idx > 0) {
          events.push({
            id: `ev_gf_in_${idx}_${gf.id}`,
            timestamp: pt.recordedAt,
            type: 'geofence_enter',
            label: `Entered ${gf.name}`,
            details: `${Math.round(pt.speedKmh)} km/h`,
            lat: pt.lat,
            lng: pt.lng,
            pointIndex: idx,
          });
        }
      } else if (!inside && wasInside) {
        insideZones.delete(gf.id);
        events.push({
          id: `ev_gf_out_${idx}_${gf.id}`,
          timestamp: pt.recordedAt,
          type: 'geofence_exit',
          label: `Exited ${gf.name}`,
          details: `${Math.round(pt.speedKmh)} km/h`,
          lat: pt.lat,
          lng: pt.lng,
          pointIndex: idx,
        });
      }
    }

    if (pt.speedKmh > overspeedKmh && ts - lastOverspeedAt > 60000) {
      lastOverspeedAt = ts;
      events.push({
        id: `ev_spd_${idx}`,
        timestamp: pt.recordedAt,
        type: 'overspeed',
        label: `Overspeed ${Math.round(pt.speedKmh)} km/h`,
        details: `Limit ${overspeedKmh} km/h`,
        lat: pt.lat,
        lng: pt.lng,
        pointIndex: idx,
      });
    }

    if (pt.isMock && ts - lastMockAt > 180000) {
      lastMockAt = ts;
      events.push({
        id: `ev_mock_${idx}`,
        timestamp: pt.recordedAt,
        type: 'mock_gps',
        label: 'Mock GPS detected',
        details: 'Simulated location flag active',
        lat: pt.lat,
        lng: pt.lng,
        pointIndex: idx,
      });
    }

    if (pt.batteryPct > 0 && pt.batteryPct <= 15 && !pt.isCharging && ts - lastLowBatteryAt > 600000) {
      lastLowBatteryAt = ts;
      events.push({
        id: `ev_bat_${idx}`,
        timestamp: pt.recordedAt,
        type: 'low_battery',
        label: `Low battery (${pt.batteryPct}%)`,
        details: 'Not charging',
        lat: pt.lat,
        lng: pt.lng,
        pointIndex: idx,
      });
    }
  });

  // 2. Group into preliminary runs split by signal gaps and stationary runs >= minStopSec
  const packets: HistoryPacket[] = [];
  let tripCounter = 0;
  let stopCounter = 0;

  type RunMode = 'trip' | 'stop';
  let currentMode: RunMode = isPointMoving(points[0], undefined) ? 'trip' : 'stop';
  let runStartIdx = 0;
  let pendingStopStartIdx: number | null = null;

  const flushRun = (mode: RunMode, startIdx: number, endIdx: number) => {
    if (endIdx < startIdx) return;
    const startPt = points[startIdx];
    const endPt = points[endIdx];
    const durationSec = Math.max(0, Math.round((Date.parse(endPt.recordedAt) - Date.parse(startPt.recordedAt)) / 1000));

    let distanceM = 0;
    let maxSpeed = 0;
    let speedSum = 0;
    let speedCount = 0;
    let batterySum = 0;

    for (let i = startIdx; i <= endIdx; i++) {
      const p = points[i];
      if (i > startIdx) {
        distanceM += haversineMeters(points[i - 1].lat, points[i - 1].lng, p.lat, p.lng);
      }
      if (Number.isFinite(p.speedKmh)) {
        if (p.speedKmh > maxSpeed) maxSpeed = p.speedKmh;
        speedSum += p.speedKmh;
        speedCount++;
      }
      batterySum += p.batteryPct || 0;
    }

    const distanceKm = Number((distanceM / 1000).toFixed(2));
    const count = endIdx - startIdx + 1;

    if (mode === 'trip') {
      // Treat tiny GPS-drift non-trips as stops instead if stationary overall
      if (durationSec < 15 && distanceM < 40 && points.length > 2) return;
      tripCounter++;
      const avgSpeedKmh =
        durationSec > 0
          ? Math.round((distanceKm / (durationSec / 3600)) * 10) / 10
          : speedCount
          ? Math.round(speedSum / speedCount)
          : 0;
      packets.push({
        id: `trip_${tripCounter}_${startIdx}`,
        type: 'trip',
        tripNumber: tripCounter,
        startTime: startPt.recordedAt,
        endTime: endPt.recordedAt,
        durationSec,
        distanceKm,
        avgSpeedKmh: Number.isFinite(avgSpeedKmh) ? Math.round(avgSpeedKmh) : 0,
        maxSpeedKmh: Math.round(maxSpeed),
        startLat: startPt.lat,
        startLng: startPt.lng,
        endLat: endPt.lat,
        endLng: endPt.lng,
        startPlace: nearestPlaceName(startPt.lat, startPt.lng, landmarks, geofences),
        endPlace: nearestPlaceName(endPt.lat, endPt.lng, landmarks, geofences),
        startIndex: startIdx,
        endIndex: endIdx,
        pointCount: count,
      });
    } else {
      if (durationSec < minStopSec && startIdx > 0 && endIdx < points.length - 1) return;
      stopCounter++;
      packets.push({
        id: `stop_${stopCounter}_${startIdx}`,
        type: 'stop',
        stopNumber: stopCounter,
        startTime: startPt.recordedAt,
        endTime: endPt.recordedAt,
        durationSec,
        lat: startPt.lat,
        lng: startPt.lng,
        placeName: nearestPlaceName(startPt.lat, startPt.lng, landmarks, geofences),
        avgBatteryPct: Math.round(batterySum / count),
        startIndex: startIdx,
        endIndex: endIdx,
        pointCount: count,
      });
    }
  };

  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const dtSec = Math.max(0, (Date.parse(curr.recordedAt) - Date.parse(prev.recordedAt)) / 1000);

    if (dtSec > gapSec) {
      // Close active run cleanly before inserting a signal gap packet
      if (currentMode === 'trip' && pendingStopStartIdx !== null) {
        flushRun('trip', runStartIdx, Math.max(runStartIdx, pendingStopStartIdx - 1));
        flushRun('stop', pendingStopStartIdx, i - 1);
      } else {
        flushRun(currentMode, runStartIdx, i - 1);
      }
      pendingStopStartIdx = null;
      const gapDistKm = Number((haversineMeters(prev.lat, prev.lng, curr.lat, curr.lng) / 1000).toFixed(2));
      packets.push({
        id: `gap_${i}`,
        type: 'gap',
        startTime: prev.recordedAt,
        endTime: curr.recordedAt,
        durationSec: Math.round(dtSec),
        distanceKm: gapDistKm,
        startIndex: i - 1,
        endIndex: i,
      });
      currentMode = isPointMoving(curr, prev) ? 'trip' : 'stop';
      runStartIdx = i;
      continue;
    }

    const moving = isPointMoving(curr, prev);

    if (currentMode === 'trip') {
      if (!moving) {
        if (pendingStopStartIdx === null) {
          pendingStopStartIdx = i - 1;
        }
        const stoppedForSec = (Date.parse(curr.recordedAt) - Date.parse(points[pendingStopStartIdx].recordedAt)) / 1000;
        if (stoppedForSec >= minStopSec) {
          // Confirmed stop: close Trip right before pendingStopStartIdx, start Stop
          flushRun('trip', runStartIdx, Math.max(runStartIdx, pendingStopStartIdx));
          currentMode = 'stop';
          runStartIdx = pendingStopStartIdx;
          pendingStopStartIdx = null;
        }
      } else {
        // Vehicle resumed moving before minStopSec -> keep the continuous trip!
        pendingStopStartIdx = null;
      }
    } else {
      // Currently in Stop mode
      if (moving) {
        const movedFromAnchor = haversineMeters(points[runStartIdx].lat, points[runStartIdx].lng, curr.lat, curr.lng);
        if (movedFromAnchor >= 25 || (curr.speedKmh > 6)) {
          flushRun('stop', runStartIdx, i - 1);
          currentMode = 'trip';
          runStartIdx = Math.max(0, i - 1);
        }
      }
    }
  }

  // Finalize tail run
  if (currentMode === 'trip' && pendingStopStartIdx !== null) {
    const tailStopSec =
      (Date.parse(points[points.length - 1].recordedAt) -
        Date.parse(points[pendingStopStartIdx].recordedAt)) /
      1000;
    if (tailStopSec >= minStopSec) {
      flushRun('trip', runStartIdx, Math.max(runStartIdx, pendingStopStartIdx));
      flushRun('stop', pendingStopStartIdx, points.length - 1);
    } else {
      flushRun('trip', runStartIdx, points.length - 1);
    }
  } else {
    flushRun(currentMode, runStartIdx, points.length - 1);
  }

  // 3. Summary metrics
  let totalDistanceKm = 0;
  let driveDurationSec = 0;
  let stopDurationSec = 0;
  let gapDurationSec = 0;
  let maxSpeedKmh = 0;
  let tripCount = 0;
  let stopCount = 0;

  for (const p of points) {
    if (Number.isFinite(p.speedKmh) && p.speedKmh > maxSpeedKmh) maxSpeedKmh = p.speedKmh;
  }

  for (const pk of packets) {
    if (pk.type === 'trip') {
      tripCount++;
      totalDistanceKm += pk.distanceKm;
      driveDurationSec += pk.durationSec;
    } else if (pk.type === 'stop') {
      stopCount++;
      stopDurationSec += pk.durationSec;
    } else {
      gapDurationSec += pk.durationSec;
    }
  }

  totalDistanceKm = Number(totalDistanceKm.toFixed(2));
  const avgMovingSpeedKmh =
    driveDurationSec > 0 ? Math.round((totalDistanceKm / (driveDurationSec / 3600)) * 10) / 10 : 0;

  return {
    packets,
    events,
    summary: {
      totalDistanceKm,
      driveDurationSec,
      stopDurationSec,
      gapDurationSec,
      tripCount,
      stopCount,
      maxSpeedKmh: Math.round(maxSpeedKmh),
      avgMovingSpeedKmh: Number.isFinite(avgMovingSpeedKmh) ? Math.round(avgMovingSpeedKmh) : 0,
      pointCount: points.length,
      batteryStart: points[0].batteryPct,
      batteryEnd: points[points.length - 1].batteryPct,
      startTime: points[0].recordedAt,
      endTime: points[points.length - 1].recordedAt,
    },
  };
}
