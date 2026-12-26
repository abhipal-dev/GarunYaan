import type { TelemetryPoint, VehicleLiveState } from '../../../shared/types.js';

/**
 * Haversine distance in km between two lat/lng coordinates.
 * Used to drop impossible GPS teleportation spikes before saving routes.
 */
function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * In-memory telemetry store for local development without Docker/PostgreSQL.
 */
class TelemetryStore {
  private seenPointIds = new Set<string>();
  private routeHistory = new Map<string, TelemetryPoint[]>();
  private latestVehicles = new Map<string, VehicleLiveState>();

  constructor() {
    this.latestVehicles.set('veh_up80_101', {
      vehicleId: 'veh_up80_101',
      fleetId: 'fleet_agra_01',
      registrationNumber: 'UP-80-GY-1042',
      vehicleLabel: 'Tata Ace - Agra',
      driverName: 'Rajesh Kumar',
      lat: 27.1767,
      lng: 78.0081,
      speedKmh: 0,
      heading: 45,
      batteryPct: 86,
      isCharging: true,
      isMock: true,
      onDuty: true,
      status: 'idle',
      lastSeenAt: new Date().toISOString(),
    });

    this.latestVehicles.set('veh_dl01_202', {
      vehicleId: 'veh_dl01_202',
      fleetId: 'fleet_agra_01',
      registrationNumber: 'DL-01-GY-8891',
      vehicleLabel: 'Yamuna Cargo Van',
      driverName: 'Amit Verma',
      lat: 27.4924,
      lng: 77.6737,
      speedKmh: 54,
      heading: 330,
      batteryPct: 72,
      isCharging: false,
      isMock: true,
      onDuty: true,
      status: 'moving',
      lastSeenAt: new Date().toISOString(),
    });
  }

  snapshot() {
    return { live: [...this.latestVehicles], routes: [...this.routeHistory] };
  }

  restore(state: ReturnType<TelemetryStore['snapshot']>) {
    this.latestVehicles = new Map(state.live);
    this.routeHistory = new Map(state.routes);
    this.seenPointIds.clear();
    for (const [id, points] of state.routes) {
      for (const pt of points) this.seenPointIds.add(JSON.stringify([id, pt.deviceId, pt.clientPointId]));
    }
  }

  registerVehicle(input: {
    vehicleId: string;
    fleetId: string;
    registrationNumber: string;
    vehicleLabel: string;
    driverName: string;
  }): void {
    if (this.latestVehicles.has(input.vehicleId)) return;
    this.latestVehicles.set(input.vehicleId, {
      vehicleId: input.vehicleId,
      fleetId: input.fleetId,
      registrationNumber: input.registrationNumber,
      vehicleLabel: input.vehicleLabel,
      driverName: input.driverName,
      lat: 27.1767,
      lng: 78.0081,
      speedKmh: 0,
      heading: 0,
      batteryPct: 100,
      isCharging: false,
      isMock: false,
      onDuty: false,
      status: 'offline',
      lastSeenAt: new Date().toISOString(),
    });
  }

  removeVehicle(vehicleId: string): void {
    this.latestVehicles.delete(vehicleId);
    for (const pt of this.getVehicleRoute(vehicleId)) {
      this.seenPointIds.delete(JSON.stringify([vehicleId, pt.deviceId, pt.clientPointId]));
    }
    this.routeHistory.delete(vehicleId);
  }

  ingestBatch(vehicleId: string, points: TelemetryPoint[]): {
    rejectedIds: string[];
    accepted: number;
    rejected: number;
    duplicates: number;
    latest: VehicleLiveState | null;
  } {
    const sorted = [...points].sort(
      (a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime()
    );

    if (!this.routeHistory.has(vehicleId)) {
      this.routeHistory.set(vehicleId, []);
    }
    const history = this.routeHistory.get(vehicleId)!;

    const receivedAt = new Date().toISOString();
    const previousLatest = history.at(-1);
    let accepted = 0;
    const rejectedIds: string[] = [];
    let rejected = 0;
    let duplicates = 0;

    for (const pt of sorted) {
      const key = JSON.stringify([vehicleId, pt.deviceId, pt.clientPointId]);
      if (this.seenPointIds.has(key)) {
        duplicates++;
        continue;
      }

      // Drop null-island (0,0) and wildly inaccurate cell-tower fixes (> 100m)
      if ((pt.lat === 0 && pt.lng === 0) || pt.accuracyM > 100 || Date.parse(pt.recordedAt) > Date.now() + 30000) {
        rejectedIds.push(pt.clientPointId);
        rejected++;
        continue;
      }

      // Drop impossible GPS spikes (> 220 km/h between consecutive points)
      const time = Date.parse(pt.recordedAt);
      let index = history.length;
      while (index && Date.parse(history[index - 1].recordedAt) > time) index--;
      const impossible = [history[index - 1], history[index]].some(neighbor => {
        if (!neighbor || neighbor.deviceId !== pt.deviceId) return false;
        const hours = Math.abs(time - Date.parse(neighbor.recordedAt)) / 3600000;
        return haversineKm(neighbor.lat, neighbor.lng, pt.lat, pt.lng) > 220 * hours;
      });
      if (impossible) {
        rejectedIds.push(pt.clientPointId);
        rejected++;
        continue;
      }
      this.seenPointIds.add(key);
      history.splice(index, 0, { ...pt, receivedAt });
      if (history.length > 2000) {
        const dropped = history.shift()!;
        this.seenPointIds.delete(JSON.stringify([vehicleId, dropped.deviceId, dropped.clientPointId]));
      }
      accepted++;
    }

    const newest = history[history.length - 1];
    if (!newest || newest === previousLatest) {
      return { rejectedIds, accepted, rejected, duplicates, latest: null };
    }

    const existing = this.latestVehicles.get(vehicleId);
    const updated: VehicleLiveState = {
      vehicleId,
      fleetId: existing?.fleetId ?? 'fleet_agra_01',
      registrationNumber: existing?.registrationNumber ?? vehicleId.toUpperCase(),
      vehicleLabel: existing?.vehicleLabel ?? 'Mobile Beacon Vehicle',
      driverName: existing?.driverName ?? '',
      lat: newest.lat,
      lng: newest.lng,
      speedKmh: Math.round(newest.speedKmh),
      accuracyM: newest.accuracyM,
      motionState: newest.motionState,
      altitudeM: newest.altitudeM,
      verticalAccuracyM: newest.verticalAccuracyM,
      speedAccuracyKmh: newest.speedAccuracyKmh,
      headingAccuracyDeg: newest.headingAccuracyDeg,
      hasHeading: newest.hasHeading,
      hasSpeed: newest.hasSpeed,
      powerSave: newest.powerSave,
      heading: Math.round(newest.heading),
      batteryPct: newest.batteryPct,
      isCharging: newest.isCharging,
      isMock: newest.isMock,
      onDuty: true,
      status: newest.speedKmh > 3 ? 'moving' : 'idle',
      lastSeenAt: newest.recordedAt,
      receivedAt: newest.receivedAt,
    };

    this.latestVehicles.set(vehicleId, updated);
    return { rejectedIds, accepted, rejected, duplicates, latest: updated };
  }

  getLiveVehicles(fleetId?: string): VehicleLiveState[] {
    const all = Array.from(this.latestVehicles.values());
    if (!fleetId || fleetId === 'all') return all;
    return all.filter((v) => v.fleetId === fleetId);
  }

  getVehicleRoute(vehicleId: string): TelemetryPoint[] {
    return this.routeHistory.get(vehicleId) ?? [];
  }
}

export const telemetryStore = new TelemetryStore();
