import type { TelemetryPoint, VehicleLiveState } from '@shared/types';

// Synthetic fixes stay in memory. The last sample matches the marker on the map.
function sample(index: number, time: number, secondsAgo: number): TelemetryPoint {
  const phase = time / 140000 + index;
  // Smoothly slow each device to a stop, then resume on the same path.
  const paused = Math.floor(phase / (2 * Math.PI));
  const cycle = phase - paused * 2 * Math.PI;
  const elapsed = Math.min(cycle, 4.8);
  const angle =
    (paused * 4.8 + elapsed - (4.8 * Math.sin((elapsed * 2 * Math.PI) / 4.8)) / (2 * Math.PI)) * 2.4 +
    index;
  const velocity = Math.round(27.4 * (1 - Math.cos((elapsed * 2 * Math.PI) / 4.8)));
  const stopped = velocity === 0;
  const lat = 27.1767 + ((index % 3) - 1) * 0.012;
  const lng = 78.0081 + (Math.floor(index / 3) - 1) * 0.015;
  return {
    clientPointId: index + '-' + time,
    vehicleId: 'preview-' + index,
    deviceId: 'demo-' + index,
    recordedAt: new Date(time).toISOString(),
    isMock: true,
    lat: lat + 0.004 * Math.cos(angle),
    lng: lng + 0.0045 * Math.sin(angle),
    speedKmh: velocity,
    heading: stopped ? 0 : (90 + (angle * 180) / Math.PI) % 360,
    batteryPct: Math.min(100, 95 - index * 7 + Math.floor(secondsAgo / 600)),
    accuracyM: Math.round(
      4 + 4 * (1 + Math.sin(phase * 2)) + 15 * Math.max(0, Math.cos(phase * 5)) ** 8
    ),
    isCharging: false,
    motionState: stopped ? 'stationary' : 'in_vehicle',
  };
}

export function previewFleet(now: number): VehicleLiveState[] {
  return Array.from({ length: 12 }, (_, i) => {
    const point = sample(i, i === 10 ? now - 300000 : now, 0);
    return {
      ...point,
      fleetId: 'preview',
      driverName: '',
      vehicleLabel: ['Field phone', 'GPS beacon', 'Asset tag', 'Mobile tracker'][i % 4],
      registrationNumber: 'DEMO ' + String(i + 1).padStart(2, '0'),
      onDuty: i !== 11,
      status: i === 9 ? 'offline' : point.speedKmh ? 'moving' : 'idle',
      lastSeenAt: point.recordedAt,
    };
  });
}
export function previewHistory(id: string, now: number): TelemetryPoint[] {
  const index = Number(id.slice('preview-'.length));
  if (!Number.isInteger(index) || index < 0 || index >= 11) return [];
  const end = index === 10 ? now - 300000 : now;
  return Array.from({ length: 241 }, (_, i) => {
    const seconds = (240 - i) * 60;
    return sample(index, end - seconds * 1000, seconds);
  });
}
