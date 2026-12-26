import type { VehicleLiveState } from './types';

export const defaultLimits = { battery: 20, speed: 80, accuracy: 50 };

export function healthIssues(v: VehicleLiveState, status: string, limits = defaultLimits) {
  if (status === 'Offline' || status === 'Stale') return [status === 'Stale' ? 'Stale GPS' : 'Offline'];
  if (!v.onDuty || status === 'Waiting') return [];
  const issues: string[] = [];
  if (v.batteryPct >= 0 && v.batteryPct <= limits.battery) issues.push('Low battery');
  if (v.hasSpeed !== false && Number.isFinite(v.speedKmh) && v.speedKmh > limits.speed)
    issues.push('Over speed limit');
  if ((v.accuracyM ?? 0) > limits.accuracy) issues.push('Poor GPS accuracy');
  return issues;
}
