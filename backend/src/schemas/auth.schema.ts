import { z } from 'zod';
import { findCountryByCode } from '../../../shared/countries.js';

const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_.]{3,32}$/, 'Username must be 3-32 characters (letters, numbers, _, .)');

const countrySchema = z
  .string()
  .trim()
  .toUpperCase()
  .min(2)
  .max(3)
  .default('IN');

const optionalIntlPhoneSchema = z
  .string()
  .trim()
  .optional()
  .default('')
  .transform((val) => val.replace(/[\s()-]/g, '').replace(/^\+/, ''))
  .refine((val) => val === '' || /^\d{6,15}$/.test(val), {
    message: 'Enter a valid 6-15 digit phone number',
  });

export function normalizePhoneForCountry(rawPhone: string, countryCode: string): {
  country: string;
  dialCode: string;
  phone: string;
} {
  const c = findCountryByCode(countryCode);
  let digits = rawPhone.replace(/[\s()-]/g, '').replace(/^\+/, '');
  const dialDigits = c.dialCode.replace('+', '');
  if (digits.startsWith(dialDigits) && digits.length > dialDigits.length + 5) {
    digits = digits.slice(dialDigits.length);
  }
  return { country: c.code, dialCode: c.dialCode, phone: digits };
}

export const signupSchema = z.object({
  fullName: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  fleetName: z.string().trim().min(2, 'Fleet or business name is required').max(100),
  username: usernameSchema.optional(),
  country: countrySchema,
  phone: optionalIntlPhoneSchema,
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
});

// Accepts { identifier, password } OR legacy { phone, password } OR { username, password }
export const loginSchema = z
  .object({
    identifier: z.string().trim().min(2, 'Enter your username or mobile number').optional(),
    phone: z.string().trim().optional(),
    username: z.string().trim().optional(),
    password: z.string().min(6, 'Password must be at least 6 characters').max(128),
  })
  .transform((data) => ({
    identifier: (data.identifier || data.phone || data.username || '').trim(),
    password: data.password,
  }))
  .refine((data) => data.identifier.length >= 2, {
    message: 'Enter your username or mobile number',
  });

export const createAdminSchema = z.object({
  fullName: z.string().trim().min(2, 'Admin name is required').max(80),
  username: usernameSchema,
  country: countrySchema,
  phone: optionalIntlPhoneSchema,
  companyName: z.string().trim().min(2, 'Organization / region name is required').max(100),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
  maxUsers: z.coerce.number().int().min(1, 'Allow at least 1 user').max(10000),
  maxVehicles: z.coerce.number().int().min(1, 'Allow at least 1 vehicle license').max(100000),
});

export const createFleetUserSchema = z.object({
  fullName: z.string().trim().min(2, 'Owner name is required').max(80),
  username: usernameSchema,
  country: countrySchema,
  phone: optionalIntlPhoneSchema,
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
  driverName: z.string().trim().max(60).default(''),
  driverPhone: optionalIntlPhoneSchema,
  iconId: z.string().trim().max(40).optional(),
  targetFleetId: z.string().trim().optional(),
});

export const saveSubUserSchema = z.object({
  avatar: z.string().max(16000).regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]*={0,2}$/).nullable().optional(),
  role: z.enum(['admin', 'fleet']).default('fleet'),
  fullName: z.string().trim().min(2, 'Name is required').max(80),
  fleetName: z.string().trim().min(2, 'Company / fleet name is required').max(100),
  username: usernameSchema,
  country: countrySchema,
  phone: optionalIntlPhoneSchema,
  password: z.string().min(6, 'Password must be at least 6 characters').max(128).optional(),
  status: z.enum(['active', 'suspended']).default('active'),
  expiresAt: z.string().trim().optional(),
  mapRegion: z.string().trim().max(60).optional(),
  speedUnit: z.enum(['kmh', 'mph']).optional(),
  permissions: z.array(z.string().trim()).default([]),
  maxUsers: z.coerce.number().int().min(0).max(10000).default(0),
  maxVehicles: z.coerce.number().int().min(1).max(100000).default(1),
  rateInr: z.coerce.number().min(0).max(1000000).optional(),
  periodicity: z.enum(['Lifetime', 'Monthly', 'Yearly']).optional(),
  licenseNote: z.string().trim().max(120).optional(),
});

export const deleteUsersSchema = z.object({
  userIds: z.array(z.string().trim().min(1)).min(1),
});

export const moveVehiclesSchema = z.object({
  vehicleIds: z.array(z.string().trim().min(1)).min(1),
  targetFleetId: z.string().trim().min(1),
});

export const resetPasswordSchema = z.object({
  identifier: z.string().trim().min(2, 'Enter your username or mobile number'),
  verification: z.string().trim().min(2, 'Enter your fleet name or saved mobile number to verify'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters').max(128),
});

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2, 'Name must be at least 2 characters').max(80).optional(),
  fleetName: z.string().trim().min(2, 'Fleet or business name is required').max(100).optional(),
  country: countrySchema.optional(),
  phone: optionalIntlPhoneSchema.optional(),
  mapRegion: z.string().trim().max(60).optional(),
  speedUnit: z.enum(['kmh', 'mph']).optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password').max(128),
  newPassword: z.string().min(6, 'New password must be at least 6 characters').max(128),
});
