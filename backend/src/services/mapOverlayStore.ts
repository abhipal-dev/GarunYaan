import { randomBytes } from 'node:crypto';
import type { AuthUser, GeofenceZone, LandmarkPin, ShareLinkInfo } from '../../../shared/types.js';
import { auditStore } from './auditStore.js';

function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

class MapOverlayStore {
  private landmarks = new Map<string, LandmarkPin>();
  private geofences = new Map<string, GeofenceZone>();
  private shares = new Map<string, ShareLinkInfo>();
  private vehicleInsideZones = new Map<string, Set<string>>();

  snapshot() {
    return {
      landmarks: Array.from(this.landmarks.values()),
      geofences: Array.from(this.geofences.values()),
      shares: Array.from(this.shares.values()),
    };
  }

  restore(data?: { landmarks?: LandmarkPin[]; geofences?: GeofenceZone[]; shares?: ShareLinkInfo[] }) {
    this.landmarks.clear();
    this.geofences.clear();
    this.shares.clear();
    this.vehicleInsideZones.clear();

    for (const lm of data?.landmarks || []) {
      if (lm?.id) this.landmarks.set(lm.id, lm);
    }
    for (const gf of data?.geofences || []) {
      if (gf?.id) this.geofences.set(gf.id, gf);
    }
    const now = Date.now();
    for (const sh of data?.shares || []) {
      if (sh?.token && Date.parse(sh.expiresAt) > now) {
        this.shares.set(sh.token, sh);
      }
    }
  }

  listLandmarks(actor: AuthUser): LandmarkPin[] {
    const all = Array.from(this.landmarks.values());
    if (actor.role === 'root') return all;
    return all.filter((l) => l.fleetId === actor.fleetId || l.createdBy === actor.username);
  }

  addLandmark(
    actor: AuthUser,
    input: { name: string; iconId: string; lat: number; lng: number; notes?: string }
  ): LandmarkPin {
    const item: LandmarkPin = {
      id: `lm_${randomBytes(4).toString('hex')}`,
      fleetId: actor.fleetId,
      name: input.name.trim(),
      iconId: input.iconId || 'warehouse',
      lat: input.lat,
      lng: input.lng,
      notes: input.notes?.trim() || undefined,
      createdBy: actor.username,
      createdAt: new Date().toISOString(),
    };
    this.landmarks.set(item.id, item);
    auditStore.record({
      actor: actor.username,
      action: 'Landmark added',
      target: item.name,
      details: `${item.lat.toFixed(4)}, ${item.lng.toFixed(4)}`,
    });
    return item;
  }

  removeLandmark(
    actor: AuthUser,
    id: string
  ): { ok: true } | { ok: false; statusCode: number; error: string } {
    const existing = this.landmarks.get(id);
    if (!existing) return { ok: false, statusCode: 404, error: 'Landmark not found.' };
    if (
      actor.role !== 'root' &&
      existing.fleetId !== actor.fleetId &&
      existing.createdBy !== actor.username
    ) {
      return { ok: false, statusCode: 403, error: 'Permission denied.' };
    }
    this.landmarks.delete(id);
    auditStore.record({
      actor: actor.username,
      action: 'Landmark removed',
      target: existing.name,
    });
    return { ok: true };
  }

  listGeofences(actor: AuthUser): GeofenceZone[] {
    const all = Array.from(this.geofences.values());
    if (actor.role === 'root') return all;
    return all.filter((g) => g.fleetId === actor.fleetId || g.createdBy === actor.username);
  }

  addGeofence(
    actor: AuthUser,
    input: { name: string; iconId: string; lat: number; lng: number; radiusM: number }
  ): GeofenceZone {
    const zone: GeofenceZone = {
      id: `gf_${randomBytes(4).toString('hex')}`,
      fleetId: actor.fleetId,
      name: input.name.trim(),
      iconId: input.iconId || 'zone',
      lat: input.lat,
      lng: input.lng,
      radiusM: Math.max(50, Math.min(50000, Math.round(input.radiusM))),
      createdBy: actor.username,
      createdAt: new Date().toISOString(),
    };
    this.geofences.set(zone.id, zone);
    auditStore.record({
      actor: actor.username,
      action: 'Geofence created',
      target: zone.name,
      details: `${zone.radiusM}m radius`,
    });
    return zone;
  }

  removeGeofence(
    actor: AuthUser,
    id: string
  ): { ok: true } | { ok: false; statusCode: number; error: string } {
    const existing = this.geofences.get(id);
    if (!existing) return { ok: false, statusCode: 404, error: 'Geofence not found.' };
    if (
      actor.role !== 'root' &&
      existing.fleetId !== actor.fleetId &&
      existing.createdBy !== actor.username
    ) {
      return { ok: false, statusCode: 403, error: 'Permission denied.' };
    }
    this.geofences.delete(id);
    for (const set of this.vehicleInsideZones.values()) set.delete(id);
    auditStore.record({
      actor: actor.username,
      action: 'Geofence removed',
      target: existing.name,
    });
    return { ok: true };
  }

  checkGeofenceCrossings(
    vehicleId: string,
    fleetId: string,
    registrationNumber: string,
    lat: number,
    lng: number
  ): void {
    const prevInside = this.vehicleInsideZones.get(vehicleId);
    const nextInside = new Set<string>();

    for (const zone of this.geofences.values()) {
      if (zone.fleetId !== fleetId) continue;
      const dist = haversineMeters(lat, lng, zone.lat, zone.lng);
      if (dist <= zone.radiusM) {
        nextInside.add(zone.id);
        if (prevInside && !prevInside.has(zone.id)) {
          auditStore.record({
            actor: fleetId,
            action: 'Geofence entered',
            target: registrationNumber,
            details: zone.name,
          });
        }
      } else if (prevInside?.has(zone.id)) {
        auditStore.record({
          actor: fleetId,
          action: 'Geofence exited',
          target: registrationNumber,
          details: zone.name,
        });
      }
    }

    this.vehicleInsideZones.set(vehicleId, nextInside);
  }

  createShareLink(actor: AuthUser, vehicleId: string, fleetId: string, registrationNumber: string): ShareLinkInfo {
    const token = randomBytes(16).toString('base64url');
    const info: ShareLinkInfo = {
      token,
      vehicleId,
      fleetId,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      createdBy: actor.username,
      createdAt: new Date().toISOString(),
    };
    this.shares.set(token, info);
    auditStore.record({
      actor: actor.username,
      action: 'Live link shared',
      target: registrationNumber,
      details: 'Valid 24h',
    });
    return info;
  }

  getShareLink(token: string): ShareLinkInfo | null {
    const info = this.shares.get(token);
    if (!info) return null;
    if (Date.parse(info.expiresAt) <= Date.now()) {
      this.shares.delete(token);
      return null;
    }
    return info;
  }
}

export const mapOverlayStore = new MapOverlayStore();
