import { z } from 'zod';

export const telemetryPointSchema = z.object({
  clientPointId: z.string().min(3).max(120),
  vehicleId: z.string().min(2).max(64),
  deviceId: z.string().min(2).max(64),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  accuracyM: z.number().min(0).max(5000).default(15),
  speedKmh: z.number().min(0).max(300).default(0),
  altitudeM: z.number().finite().optional(),
  verticalAccuracyM: z.number().nonnegative().finite().optional(),
  speedAccuracyKmh: z.number().nonnegative().finite().optional(),
  headingAccuracyDeg: z.number().nonnegative().finite().optional(),
  hasHeading: z.boolean().optional(),
  hasSpeed: z.boolean().optional(),
  powerSave: z.boolean().optional(),
  heading: z.number().min(0).max(360).default(0),
  batteryPct: z.number().int().min(0).max(100).default(100),
  isCharging: z.boolean().default(false),
  isMock: z.boolean().default(false),
  motionState: z
    .enum(['stationary', 'walking', 'in_vehicle', 'unknown'])
    .default('unknown'),
  recordedAt: z.string().datetime({ offset: true }),
});

export const telemetryBatchSchema = z.object({
  deviceId: z.string().min(2).max(64),
  vehicleId: z.string().min(2).max(64),
  points: z.array(telemetryPointSchema).min(1).max(200),
});

export type ValidatedTelemetryBatch = z.infer<typeof telemetryBatchSchema>;
