import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { AuthUser } from '../../../shared/types.js';

interface StoredUser extends AuthUser {
  passwordHash: string;
}

const TOKEN_SECRET = process.env.AUTH_SECRET || 'garunyaan-dev-secret-change-in-prod';

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const derived = scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

function signToken(user: AuthUser): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: user.id,
      role: user.role,
      fleetId: user.fleetId,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    })
  ).toString('base64url');
  const sig = createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySignedToken(token: string): { sub: string; role: string; fleetId: string } | null {
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expectedSig = createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return { sub: parsed.sub, role: parsed.role, fleetId: parsed.fleetId };
  } catch {
    return null;
  }
}

function toPublicUser(user: StoredUser): AuthUser {
  const { passwordHash: _, ...publicUser } = user;
  return publicUser;
}

class AuthStore {
  private usersByPhone = new Map<string, StoredUser>();
  private usersById = new Map<string, StoredUser>();

  constructor() {
    // Seed one local fleet manager account for quick testing
    const demoUser: StoredUser = {
      id: 'usr_fleet_demo',
      fullName: 'Abhishek Pal',
      phone: '9870962636',
      fleetName: 'Agra Logistics',
      fleetId: 'fleet_agra_01',
      role: 'fleet',
      planTier: 'starter',
      passwordHash: hashPassword('demo1234'),
    };
    this.usersByPhone.set(demoUser.phone, demoUser);
    this.usersById.set(demoUser.id, demoUser);
  }

  signup(input: {
    fullName: string;
    fleetName: string;
    phone: string;
    password: string;
  }): { ok: true; token: string; user: AuthUser } | { ok: false; error: string } {
    if (this.usersByPhone.has(input.phone)) {
      return { ok: false, error: 'An account with this mobile number already exists.' };
    }

    const id = `usr_${randomBytes(6).toString('hex')}`;
    const fleetId = `fleet_${randomBytes(4).toString('hex')}`;
    const newUser: StoredUser = {
      id,
      fullName: input.fullName,
      phone: input.phone,
      fleetName: input.fleetName,
      fleetId,
      role: 'fleet',
      planTier: 'starter',
      passwordHash: hashPassword(input.password),
    };

    this.usersByPhone.set(newUser.phone, newUser);
    this.usersById.set(newUser.id, newUser);

    const publicUser = toPublicUser(newUser);
    return { ok: true, token: signToken(publicUser), user: publicUser };
  }

  login(phone: string, password: string): {
    ok: true;
    token: string;
    user: AuthUser;
  } | { ok: false; error: string } {
    const user = this.usersByPhone.get(phone);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return { ok: false, error: 'Invalid mobile number or password.' };
    }
    const publicUser = toPublicUser(user);
    return { ok: true, token: signToken(publicUser), user: publicUser };
  }

  getUserFromToken(token: string): AuthUser | null {
    const decoded = verifySignedToken(token);
    if (!decoded) return null;
    const user = this.usersById.get(decoded.sub);
    return user ? toPublicUser(user) : null;
  }
}

export const authStore = new AuthStore();
