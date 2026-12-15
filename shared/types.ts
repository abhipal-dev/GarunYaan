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

export interface LicensedVehicle {
  vehicleId: string;
  fleetId: string;
  fleetName: string;
  ownerUserId: string;
  registrationNumber: string;
  vehicleLabel: string;
  driverName: string;
  driverPhone: string;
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

