import { z } from 'zod';

const indianPhoneSchema = z
  .string()
  .trim()
  .transform((val) => val.replace(/[\s-]/g, '').replace(/^\+91/, ''))
  .refine((val) => /^[6-9]\d{9}$/.test(val), {
    message: 'Enter a valid 10-digit Indian mobile number',
  });

export const signupSchema = z.object({
  fullName: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  fleetName: z.string().trim().min(2, 'Fleet or business name is required').max(100),
  phone: indianPhoneSchema,
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
});

export const loginSchema = z.object({
  phone: indianPhoneSchema,
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
});
