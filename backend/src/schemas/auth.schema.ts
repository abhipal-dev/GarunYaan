import { z } from 'zod';

const indianPhoneSchema = z
  .string()
  .trim()
  .transform((val) => val.replace(/[\s-]/g, '').replace(/^\+91/, ''))
  .refine((val) => /^[6-9]\d{9}$/.test(val), {
    message: 'Enter a valid 10-digit Indian mobile number',
  });

const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_.]{3,32}$/, 'Username must be 3-32 characters (letters, numbers, _, .)');

export const signupSchema = z.object({
  fullName: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  fleetName: z.string().trim().min(2, 'Fleet or business name is required').max(100),
  phone: indianPhoneSchema,
  username: usernameSchema.optional(),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
});

// Accepts { identifier, password } OR legacy { phone, password } OR { username, password }
export const loginSchema = z
  .object({
    identifier: z.string().trim().min(2, 'Enter your mobile number or username').optional(),
    phone: z.string().trim().optional(),
    username: z.string().trim().optional(),
    password: z.string().min(6, 'Password must be at least 6 characters').max(128),
  })
  .transform((data) => ({
    identifier: (data.identifier || data.phone || data.username || '').trim(),
    password: data.password,
  }))
  .refine((data) => data.identifier.length >= 2, {
    message: 'Enter your registered mobile number or username',
  });

export const createAdminSchema = z.object({
  fullName: z.string().trim().min(2, 'Admin name is required').max(80),
  username: usernameSchema,
  phone: indianPhoneSchema,
  companyName: z.string().trim().min(2, 'Organization / region name is required').max(100),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
  maxUsers: z.coerce.number().int().min(1, 'Allow at least 1 user').max(10000),
  maxVehicles: z.coerce.number().int().min(1, 'Allow at least 1 vehicle license').max(100000),
});

export const createFleetUserSchema = z.object({
  fullName: z.string().trim().min(2, 'Owner name is required').max(80),
  username: usernameSchema,
  phone: indianPhoneSchema,
  fleetName: z.string().trim().min(2, 'Fleet name is required').max(100),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
  maxVehicles: z.coerce.number().int().min(1, 'Allow at least 1 vehicle').max(10000),
  planTier: z.enum(['starter', 'fleet', 'business']).optional(),
  parentAdminId: z.string().trim().optional(),
});

export const updateLicenseSchema = z.object({
  maxUsers: z.coerce.number().int().min(0).max(10000).optional(),
  maxVehicles: z.coerce.number().int().min(1).max(100000).optional(),
  status: z.enum(['active', 'suspended']).optional(),
});

export const createVehicleSchema = z.object({
  registrationNumber: z
    .string()
    .trim()
    .toUpperCase()
    .min(4, 'Enter vehicle number (e.g. UP-80-GY-1042)')
    .max(20),
  vehicleLabel: z.string().trim().min(2, 'Enter vehicle model or label').max(60),
  driverName: z.string().trim().min(2, 'Enter driver name').max(60),
  driverPhone: indianPhoneSchema.optional(),
  targetFleetId: z.string().trim().optional(),
});
