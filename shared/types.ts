/**
 * Shared telemetry, vehicle, licensing, and role types.
 */

import type { PermissionKey } from './permissions.js';

export type UserRole = 'root' | 'admin' | 'fleet' | 'driver' | 'viewer';

export type AccountStatus = 'active' | 'suspended';

export interface LicenseGrantRecord {
  id: string;
  createdAt: string;
  issuedDate: string;
  licenses: number;
  rateInr: number;
  periodicity: 'Lifetime' | 'Monthly' | 'Yearly';
  note?: string;
}

export type MotionState = 'stationary' | 'walking' | 'in_vehicle' | 'unknown';

export interface LicenseQuota {
  /** Maximum fleet/user accounts an Admin can create (0 for standalone fleet users) */
  maxUsers: number;
  /** Number of child fleet/user accounts currently created under this Admin */
  usedUsers: number;
  /** Total vehicle licenses allotted (Admin: pool limit across all users; Fleet/User: active cap) */
  maxVehicles: number;
  /** Vehicles currently registered/licensed (or allotted to child users for an Admin) */
  usedVehicles: number;
  /** Optional ISO expiry timestamp */
  validUntil?: string;
}

interface FixDetails {
  altitudeM?: number;
  verticalAccuracyM?: number;
  speedAccuracyKmh?: number;
  headingAccuracyDeg?: number;
  hasHeading?: boolean;
  hasSpeed?: boolean;
  powerSave?: boolean;
}

export interface TelemetryPoint extends FixDetails {
  clientPointId: string;
  vehicleId: string;
  deviceId: string;
  lat: number;
  lng: number;
  accuracyM: number;
  speedKmh: number;
  heading: number;
  batteryPct: number;
  isCharging: boolean;
  isMock: boolean;
  motionState: MotionState;
  recordedAt: string;
  receivedAt?: string;
}

export interface TelemetryBatchPayload {
  deviceId: string;
  vehicleId: string;
  points: TelemetryPoint[];
}

export interface VehicleLiveState extends FixDetails {
  accuracyM?: number;
  motionState?: MotionState;
  vehicleId: string;
  fleetId: string;
  registrationNumber: string;
  vehicleLabel: string;
  driverName: string;
  lat: number;
  lng: number;
  speedKmh: number;
  heading: number;
  batteryPct: number;
  isCharging: boolean;
  isMock: boolean;
  onDuty: boolean;
  status: 'moving' | 'idle' | 'offline';
  lastSeenAt: string;
  receivedAt?: string;
}

export interface WebSocketLiveEvent {
  type: 'vehicle_update' | 'connected';
  fleetId?: string;
  vehicle?: VehicleLiveState;
  timestamp: string;
}

export interface AuthUser {
  id: string;
  username: string;
  fullName: string;
  avatar?: string;
  country: string;
  dialCode: string;
  phone: string;
  fleetName: string;
  fleetId: string;
  role: UserRole;
  parentId?: string;
  status: AccountStatus;
  planTier: 'starter' | 'fleet' | 'business';
  permissions: PermissionKey[];
  expiresAt?: string;
  mapRegion?: string;
  speedUnit?: 'kmh' | 'mph';
  license: LicenseQuota;
  licenseHistory?: LicenseGrantRecord[];
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export type IconCategory = 'tracker' | 'landmark' | 'geofence' | 'alert';

export interface ManagedIcon {
  id: string;
  name: string;
  category: IconCategory;
  color: string;
  /** Built-in SVG key or uploaded data:image/* / custom SVG */
  symbol: string;
  svgPath?: string;
  imageUrl?: string;
  isCustom?: boolean;
  createdBy?: string;
  createdAt?: string;
}

export interface LicensedVehicle {
  vehicleId: string;
  fleetId: string;
  fleetName: string;
  ownerUserId: string;
  registrationNumber: string;
  vehicleLabel: string;
  driverName: string;
  driverPhone: string;
  iconId?: string;
  paired?: boolean;
  pairingCode: string;
  status: 'active' | 'inactive';
  createdAt: string;
}

export type SupportedLanguage = 'en' | 'ar' | 'hi';

export interface TranslationEntry {
  key: string;
  en: string;
  ar: string;
  hi: string;
  editCount?: number;
  updatedBy?: string;
  updatedAt?: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  target: string;
  details?: string;
}

export interface LandmarkPin {
  id: string;
  fleetId: string;
  name: string;
  iconId: string;
  lat: number;
  lng: number;
  notes?: string;
  createdBy: string;
  createdAt: string;
}

export interface GeofenceZone {
  id: string;
  fleetId: string;
  name: string;
  iconId: string;
  lat: number;
  lng: number;
  radiusM: number;
  createdBy: string;
  createdAt: string;
}

export interface ShareLinkInfo {
  token: string;
  vehicleId: string;
  fleetId: string;
  expiresAt: string;
  createdBy: string;
  createdAt: string;
}

export interface TripPacket {
  id: string;
  type: 'trip';
  tripNumber: number;
  startTime: string;
  endTime: string;
  durationSec: number;
  distanceKm: number;
  avgSpeedKmh: number;
  maxSpeedKmh: number;
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
  startPlace?: string;
  endPlace?: string;
  startIndex: number;
  endIndex: number;
  pointCount: number;
}

export interface StopPacket {
  id: string;
  type: 'stop';
  stopNumber: number;
  startTime: string;
  endTime: string;
  durationSec: number;
  lat: number;
  lng: number;
  placeName?: string;
  avgBatteryPct: number;
  startIndex: number;
  endIndex: number;
  pointCount: number;
}

export interface GapPacket {
  id: string;
  type: 'gap';
  startTime: string;
  endTime: string;
  durationSec: number;
  distanceKm: number;
  startIndex: number;
  endIndex: number;
}

export type HistoryPacket = TripPacket | StopPacket | GapPacket;

export interface HistoryEvent {
  id: string;
  timestamp: string;
  type: 'geofence_enter' | 'geofence_exit' | 'overspeed' | 'mock_gps' | 'low_battery';
  label: string;
  details: string;
  lat: number;
  lng: number;
  pointIndex: number;
}

export interface VehicleHistorySummary {
  totalDistanceKm: number;
  driveDurationSec: number;
  stopDurationSec: number;
  gapDurationSec: number;
  tripCount: number;
  stopCount: number;
  maxSpeedKmh: number;
  avgMovingSpeedKmh: number;
  pointCount: number;
  batteryStart?: number;
  batteryEnd?: number;
  startTime?: string;
  endTime?: string;
}

export interface VehicleHistoryResponse {
  vehicleId: string;
  from: string;
  to: string;
  minStopSec: number;
  overspeedKmh: number;
  points: TelemetryPoint[];
  packets: HistoryPacket[];
  events: HistoryEvent[];
  summary: VehicleHistorySummary;
}

