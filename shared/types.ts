/**
 * Shared telemetry, vehicle, and role types.
 */

export type UserRole = 'root' | 'admin' | 'fleet' | 'driver' | 'viewer';

export type MotionState = 'stationary' | 'walking' | 'in_vehicle' | 'unknown';

export interface TelemetryPoint {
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

export interface VehicleLiveState {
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
  fullName: string;
  phone: string;
  fleetName: string;
  fleetId: string;
  role: UserRole;
  planTier: 'starter' | 'fleet' | 'business';
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}
