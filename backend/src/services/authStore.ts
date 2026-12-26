import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import {
  ALL_PERMISSIONS,
  PERMISSION_TEMPLATES,
  type PermissionKey,
} from '../../../shared/permissions.js';
import type {
  AccountStatus,
  AuthUser,
  LicenseGrantRecord,
  LicensedVehicle,
  UserRole,
} from '../../../shared/types.js';
import { normalizePhoneForCountry } from '../schemas/auth.schema.js';
import { telemetryStore } from './telemetryStore.js';

interface StoredUser {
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
  maxUsers: number;
  maxVehicles: number;
  licenseHistory: LicenseGrantRecord[];
  createdAt: string;
  passwordHash: string;
}


function seedPassword(local: string, root = false): string {
  if (process.env.NODE_ENV !== 'production') return local;
  if (!root) return randomBytes(32).toString('hex');
  const password = process.env.GY_ROOT_PASSWORD;
  if (!password || password.length < 20 || password.length > 128) {
    throw new Error('Set GY_ROOT_PASSWORD to a random 20-128 character value');
  }
  return password;
}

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

function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

const sessions = new Map<string, { sub: string; expires: number }>();
export const digest = (value: string) => createHash('sha256').update(value).digest('hex');

function signToken(user: AuthUser): string {
  const token = randomBytes(32).toString('base64url');
  for (const [key, session] of sessions) {
    if (session.expires <= Date.now()) sessions.delete(key);
  }
  sessions.set(digest(token), { sub: user.id, expires: Date.now() + 86400000 });
  return token;
}

function sanitizePermissions(raw: string[]): PermissionKey[] {
  const validSet = new Set<string>(ALL_PERMISSIONS);
  return Array.from(new Set(raw.filter((k): k is PermissionKey => validSet.has(k))));
}

class AuthStore {
  private usersById = new Map<string, StoredUser>();
  private usersByPhoneKey = new Map<string, StoredUser>();
  private usersByUsername = new Map<string, StoredUser>();
  private vehiclesById = new Map<string, LicensedVehicle>();

  constructor() {
    const now = new Date().toISOString();
    const partnerPerms =
      PERMISSION_TEMPLATES.find((t) => t.id === 'partner_admin')?.keys || ALL_PERMISSIONS;
    const cargoPerms =
      PERMISSION_TEMPLATES.find((t) => t.id === 'cargo_fleet')?.keys || ['LIVE_MAP'];

    // 1. Root Super-Owner Account (holds ALL permissions)
    this.saveUser({
      id: 'usr_root_owner',
      username: 'root',
      fullName: 'Abhishek Pal',
      country: 'IN',
      dialCode: '+91',
      phone: '9870962636',
      fleetName: 'GarunYaan HQ',
      fleetId: 'platform_root',
      role: 'root',
      status: 'active',
      planTier: 'business',
      permissions: [...ALL_PERMISSIONS],
      mapRegion: 'All India',
      speedUnit: 'kmh',
      maxUsers: 1000,
      maxVehicles: 50000,
      licenseHistory: [],
      createdAt: now,
      passwordHash: hashPassword(seedPassword('root1234', true)),
    });

    // 2. Sample Admin Partner managed by Root
    this.saveUser({
      id: 'usr_admin_north',
      username: 'admin_agra',
      fullName: 'Vikram Singh',
      country: 'IN',
      dialCode: '+91',
      phone: '',
      fleetName: 'Braj Mobility Partners',
      fleetId: 'partner_braj_01',
      role: 'admin',
      parentId: 'usr_root_owner',
      status: 'active',
      planTier: 'business',
      permissions: [...partnerPerms],
      expiresAt: '2027-12-31',
      mapRegion: 'Agra & NCR',
      speedUnit: 'kmh',
      maxUsers: 10,
      maxVehicles: 40,
      licenseHistory: [
        {
          id: 'lic_1',
          createdAt: now,
          issuedDate: '2026-12-01',
          licenses: 40,
          rateInr: 149,
          periodicity: 'Monthly',
          note: 'Initial regional partner pool',
        },
      ],
      createdAt: now,
      passwordHash: hashPassword(seedPassword('admin1234')),
    });

    // 3. Sample Fleet/User account owned under admin_agra
    this.saveUser({
      id: 'usr_fleet_demo',
      username: 'agra_fleet',
      fullName: 'Sandeep Sharma',
      country: 'IN',
      dialCode: '+91',
      phone: '',
      fleetName: 'Agra Logistics',
      fleetId: 'fleet_agra_01',
      role: 'fleet',
      parentId: 'usr_admin_north',
      status: 'active',
      planTier: 'fleet',
      permissions: [...cargoPerms],
      expiresAt: '2027-06-30',
      mapRegion: 'Agra',
      speedUnit: 'kmh',
      maxUsers: 0,
      maxVehicles: 5,
      licenseHistory: [
        {
          id: 'lic_2',
          createdAt: now,
          issuedDate: '2026-12-05',
          licenses: 5,
          rateInr: 149,
          periodicity: 'Monthly',
          note: 'Starter fleet batch',
        },
      ],
      createdAt: now,
      passwordHash: hashPassword(seedPassword('demo1234')),
    });

    // Seed initial licensed vehicles matching TelemetryStore
    this.vehiclesById.set('veh_up80_101', {
      vehicleId: 'veh_up80_101',
      fleetId: 'fleet_agra_01',
      fleetName: 'Agra Logistics',
      ownerUserId: 'usr_fleet_demo',
      registrationNumber: 'UP-80-GY-1042',
      vehicleLabel: 'Tata Ace - Agra',
      driverName: 'Rajesh Kumar',
      driverPhone: '',
      pairingCode: '',
      status: 'active',
      createdAt: now,
    });
    this.vehiclesById.set('veh_dl01_202', {
      vehicleId: 'veh_dl01_202',
      fleetId: 'fleet_agra_01',
      fleetName: 'Agra Logistics',
      ownerUserId: 'usr_fleet_demo',
      registrationNumber: 'DL-01-GY-8891',
      vehicleLabel: 'Yamuna Cargo Van',
      driverName: 'Amit Verma',
      driverPhone: '',
      pairingCode: '',
      status: 'active',
      createdAt: now,
    });
  }

  snapshot() {
    return { users: [...this.usersById.values()], vehicles: [...this.vehiclesById.values()], sessions: [...sessions] };
  }

  restore(state: ReturnType<AuthStore['snapshot']>) {
    this.usersById.clear();
    this.usersByUsername.clear();
    this.usersByPhoneKey.clear();
    sessions.clear();
    state.users.forEach(user => this.saveUser(user));
    state.sessions.forEach(([key, session]) => sessions.set(key, session));
    this.vehiclesById = new Map(state.vehicles.map(v => [v.vehicleId, v]));
  }

  vehicle(id: string) {
    return this.vehiclesById.get(id);
  }

  logout(token: string) {
    sessions.delete(digest(token));
  }

  private saveUser(user: StoredUser): void {
    this.usersById.set(user.id, user);
    this.usersByUsername.set(user.username.toLowerCase(), user);
    if (user.phone) {
      const e164 = `${user.dialCode}${user.phone}`;
      this.usersByPhoneKey.set(e164, user);
      if (!this.usersByPhoneKey.has(user.phone)) {
        this.usersByPhoneKey.set(user.phone, user);
      }
    }
  }

  private hasPhoneConflict(dialCode: string, phone: string, excludeUserId?: string): boolean {
    if (!phone) return false;
    const existing = this.usersByPhoneKey.get(`${dialCode}${phone}`);
    return Boolean(existing && existing.id !== excludeUserId);
  }

  private countFleetVehicles(fleetId: string): number {
    let count = 0;
    for (const v of this.vehiclesById.values()) {
      if (v.fleetId === fleetId && v.status === 'active') count++;
    }
    return count;
  }

  private getChildUsers(parentId: string): StoredUser[] {
    const out: StoredUser[] = [];
    for (const u of this.usersById.values()) {
      if (u.parentId === parentId) out.push(u);
    }
    return out;
  }

  private computeAllocatedVehiclesForAdmin(adminId: string): number {
    return this.getChildUsers(adminId).reduce((sum, child) => sum + child.maxVehicles, 0);
  }

  /** Verifies that every permission requested is held by the parent actor. */
  private assertPermissionsWithinParent(
    actor: AuthUser,
    requested: PermissionKey[]
  ): { ok: true; permissions: PermissionKey[] } | { ok: false; error: string } {
    if (actor.role === 'root') {
      return { ok: true, permissions: requested };
    }
    const actorSet = new Set(actor.permissions);
    const forbidden = requested.find((p) => !actorSet.has(p));
    if (forbidden) {
      return {
        ok: false,
        error: `Permission "${forbidden}" cannot be granted because your own account does not hold it.`,
      };
    }
    return { ok: true, permissions: requested };
  }

  /** Strips removed permissions from all sub-users when a parent Admin loses access. */
  private cascadeStripPermissions(parentId: string, allowedSet: Set<PermissionKey>): void {
    for (const child of this.getChildUsers(parentId)) {
      child.permissions = child.permissions.filter((p) => allowedSet.has(p));
      this.cascadeStripPermissions(child.id, allowedSet);
    }
  }

  toPublicUser(user: StoredUser): AuthUser {
    let usedUsers = 0;
    let usedVehicles = 0;

    if (user.role === 'root') {
      usedUsers = Array.from(this.usersById.values()).filter(
        (u) => u.role === 'admin' || u.role === 'fleet'
      ).length;
      usedVehicles = Array.from(this.vehiclesById.values()).filter((v) => v.status === 'active').length;
    } else if (user.role === 'admin') {
      const children = this.getChildUsers(user.id);
      usedUsers = children.length;
      usedVehicles = this.computeAllocatedVehiclesForAdmin(user.id);
    } else {
      usedUsers = 0;
      usedVehicles = this.countFleetVehicles(user.fleetId);
    }

    return {
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      avatar: user.avatar,
      country: user.country,
      dialCode: user.dialCode,
      phone: user.phone,
      fleetName: user.fleetName,
      fleetId: user.fleetId,
      role: user.role,
      parentId: user.parentId,
      status: user.status,
      planTier: user.planTier,
      permissions: [...user.permissions],
      expiresAt: user.expiresAt,
      mapRegion: user.mapRegion,
      speedUnit: user.speedUnit,
      licenseHistory: [...user.licenseHistory],
      createdAt: user.createdAt,
      license: {
        maxUsers: user.maxUsers,
        usedUsers,
        maxVehicles: user.maxVehicles,
        usedVehicles,
      },
    };
  }

  private deriveUniqueUsername(baseRaw: string): string {
    const clean =
      baseRaw
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, '_')
        .replace(/_+/g, '_')
        .slice(0, 20) || 'fleet';
    let candidate = clean.length >= 3 ? clean : `${clean}_gy`;
    let suffix = 1;
    while (this.usersByUsername.has(candidate)) {
      candidate = `${clean.slice(0, 16)}_${suffix++}`;
    }
    return candidate;
  }

  signup(input: {
    fullName: string;
    fleetName: string;
    username?: string;
    country: string;
    phone: string;
    password: string;
  }): { ok: true; token: string; user: AuthUser } | { ok: false; error: string } {
    const normPhone = normalizePhoneForCountry(input.phone, input.country);
    if (this.hasPhoneConflict(normPhone.dialCode, normPhone.phone)) {
      return { ok: false, error: 'An account with this mobile number already exists.' };
    }

    const username = input.username
      ? normalizeUsername(input.username)
      : this.deriveUniqueUsername(input.fleetName);

    if (this.usersByUsername.has(username)) {
      return { ok: false, error: 'This username is already taken. Try another.' };
    }

    const cargoPerms =
      PERMISSION_TEMPLATES.find((t) => t.id === 'cargo_fleet')?.keys || ['LIVE_MAP'];

    const id = `usr_${randomBytes(6).toString('hex')}`;
    const fleetId = `fleet_${randomBytes(4).toString('hex')}`;
    const newUser: StoredUser = {
      id,
      username,
      fullName: input.fullName,
      country: normPhone.country,
      dialCode: normPhone.dialCode,
      phone: normPhone.phone,
      fleetName: input.fleetName,
      fleetId,
      role: 'fleet',
      parentId: 'usr_root_owner',
      status: 'active',
      planTier: 'starter',
      permissions: [...cargoPerms],
      mapRegion: 'All India',
      speedUnit: 'kmh',
      maxUsers: 0,
      maxVehicles: 1,
      licenseHistory: [],
      createdAt: new Date().toISOString(),
      passwordHash: hashPassword(input.password),
    };

    this.saveUser(newUser);
    const publicUser = this.toPublicUser(newUser);
    return { ok: true, token: signToken(publicUser), user: publicUser };
  }

  private findUserByIdentifier(identifier: string): StoredUser | undefined {
    const cleanedPhone = identifier.trim().replace(/[\s()-]/g, '');
    let user = this.usersByUsername.get(normalizeUsername(identifier));

    if (!user && /^\+?\d{6,16}$/.test(cleanedPhone)) {
      user =
        this.usersByPhoneKey.get(cleanedPhone) ||
        this.usersByPhoneKey.get(cleanedPhone.replace(/^\+/, '')) ||
        this.usersByPhoneKey.get(`+91${cleanedPhone.replace(/^91/, '')}`);
    }
    return user;
  }

  login(identifier: string, password: string): {
    ok: true;
    token: string;
    user: AuthUser;
  } | { ok: false; error: string } {
    const user = this.findUserByIdentifier(identifier);

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return { ok: false, error: 'Invalid username / mobile number or password.' };
    }

    if (user.status === 'suspended') {
      return { ok: false, error: 'This account is suspended. Contact your GarunYaan administrator.' };
    }

    const publicUser = this.toPublicUser(user);
    return { ok: true, token: signToken(publicUser), user: publicUser };
  }

  private getDemoFleetUser(): StoredUser | undefined {
    return this.usersById.get('usr_fleet_demo') || this.usersByUsername.get('agra_fleet');
  }

  hasDemoFleet(): boolean {
    const user = this.getDemoFleetUser();
    return Boolean(user && user.status === 'active');
  }

  loginDemoFleet(): {
    ok: true;
    token: string;
    user: AuthUser;
  } | { ok: false; error: string } {
    const user = this.getDemoFleetUser();
    if (!user || user.status === 'suspended') {
      return { ok: false, error: 'The demo fleet account is currently unavailable.' };
    }
    const publicUser = this.toPublicUser(user);
    return { ok: true, token: signToken(publicUser), user: publicUser };
  }

  resetPassword(input: {
    identifier: string;
    verification: string;
    newPassword: string;
  }): { ok: true } | { ok: false; statusCode: number; error: string } {
    const user = this.findUserByIdentifier(input.identifier);
    if (!user) {
      return { ok: false, statusCode: 404, error: 'No account found with that username or mobile.' };
    }
    if (user.status === 'suspended') {
      return { ok: false, statusCode: 403, error: 'This account is suspended.' };
    }

    const cleanVerify = input.verification.trim().toLowerCase();
    const digitsVerify = input.verification.replace(/[\s()-]/g, '').replace(/^\+/, '');
    const fleetMatches = user.fleetName.trim().toLowerCase() === cleanVerify;
    const fullNameMatches = user.fullName.trim().toLowerCase() === cleanVerify;
    const phoneMatches =
      Boolean(user.phone) &&
      (digitsVerify === user.phone ||
        digitsVerify === `${user.dialCode.replace('+', '')}${user.phone}`);

    if (!fleetMatches && !fullNameMatches && !phoneMatches) {
      return {
        ok: false,
        statusCode: 403,
        error: 'Verification did not match your fleet name, owner name, or saved phone.',
      };
    }

    user.passwordHash = hashPassword(input.newPassword);
    return { ok: true };
  }

  updateProfile(
    actorId: string,
    input: {
      fullName?: string;
      fleetName?: string;
      country?: string;
      phone?: string;
      mapRegion?: string;
      speedUnit?: 'kmh' | 'mph';
    }
  ): { ok: true; user: AuthUser } | { ok: false; statusCode: number; error: string } {
    const user = this.usersById.get(actorId);
    if (!user) {
      return { ok: false, statusCode: 404, error: 'Account not found.' };
    }

    if (input.fullName) user.fullName = input.fullName.trim();
    if (input.fleetName) user.fleetName = input.fleetName.trim();
    if (input.mapRegion !== undefined) user.mapRegion = input.mapRegion.trim() || undefined;
    if (input.speedUnit) user.speedUnit = input.speedUnit;

    if (input.country !== undefined || input.phone !== undefined) {
      const nextPhone = normalizePhoneForCountry(
        input.phone ?? user.phone,
        input.country ?? user.country
      );
      if (nextPhone.phone && nextPhone.phone !== user.phone) {
        const existing = this.usersByPhoneKey.get(`${nextPhone.dialCode}${nextPhone.phone}`);
        if (existing && existing.id !== user.id) {
          return { ok: false, statusCode: 409, error: 'This mobile number is already linked to another account.' };
        }
      }
      if (user.phone) {
        this.usersByPhoneKey.delete(`${user.dialCode}${user.phone}`);
        this.usersByPhoneKey.delete(user.phone);
      }
      user.country = nextPhone.country;
      user.dialCode = nextPhone.dialCode;
      user.phone = nextPhone.phone;
      if (user.phone) {
        this.usersByPhoneKey.set(`${user.dialCode}${user.phone}`, user);
        this.usersByPhoneKey.set(user.phone, user);
      }
    }

    this.saveUser(user);
    return { ok: true, user: this.toPublicUser(user) };
  }

  changePassword(
    actorId: string,
    currentPassword: string,
    newPassword: string
  ): { ok: true } | { ok: false; statusCode: number; error: string } {
    const user = this.usersById.get(actorId);
    if (!user) {
      return { ok: false, statusCode: 404, error: 'Account not found.' };
    }
    if (!verifyPassword(currentPassword, user.passwordHash)) {
      return { ok: false, statusCode: 403, error: 'Current password is incorrect.' };
    }
    user.passwordHash = hashPassword(newPassword);
    this.saveUser(user);
    return { ok: true };
  }

  getUserFromToken(token: string): AuthUser | null {
    const decoded = sessions.get(digest(token));
    if (!decoded || decoded.expires <= Date.now()) return null;
    const user = this.usersById.get(decoded.sub);
    if (!user || user.status === 'suspended') return null;
    return this.toPublicUser(user);
  }

  private wsTickets = new Map<string, { sub: string; expires: number }>();

  createWsTicket(token: string): string | null {
    const user = this.getUserFromToken(token);
    if (!user) return null;
    for (const [k, v] of this.wsTickets) {
      if (v.expires <= Date.now()) this.wsTickets.delete(k);
    }
    const ticket = randomBytes(24).toString('base64url');
    this.wsTickets.set(digest(ticket), { sub: user.id, expires: Date.now() + 60000 });
    return ticket;
  }

  getUserFromWsTicket(ticket: string): AuthUser | null {
    const hash = digest(ticket);
    const entry = this.wsTickets.get(hash);
    if (!entry) return null;
    this.wsTickets.delete(hash);
    if (entry.expires <= Date.now()) return null;
    const user = this.usersById.get(entry.sub);
    if (!user || user.status === 'suspended') return null;
    return this.toPublicUser(user);
  }

  /** Strict parent-only sub-user list: Admin sees only their direct children; Root sees all. */
  getSubUsersForActor(actor: AuthUser): AuthUser[] {
    if (actor.role === 'root') {
      return Array.from(this.usersById.values())
        .filter((u) => u.role === 'admin' || u.role === 'fleet')
        .map((u) => this.toPublicUser(u));
    }
    if (actor.role === 'admin') {
      return this.getChildUsers(actor.id).map((u) => this.toPublicUser(u));
    }
    return [];
  }

  createSubUserWizard(
    actor: AuthUser,
    input: {
      role: 'admin' | 'fleet';
      fullName: string;
      avatar?: string | null;
      fleetName: string;
      username: string;
      country: string;
      phone: string;
      password?: string;
      status: AccountStatus;
      expiresAt?: string;
      mapRegion?: string;
      speedUnit?: 'kmh' | 'mph';
      permissions: string[];
      maxUsers: number;
      maxVehicles: number;
      rateInr?: number;
      periodicity?: 'Lifetime' | 'Monthly' | 'Yearly';
      licenseNote?: string;
    }
  ): { ok: true; user: AuthUser } | { ok: false; statusCode: number; error: string } {
    if (actor.role !== 'root' && actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only Root or Admin can create sub-users.' };
    }
    if (input.role === 'admin' && actor.role !== 'root') {
      return { ok: false, statusCode: 403, error: 'Only Root can create Admin accounts.' };
    }
    if (!input.password) {
      return { ok: false, statusCode: 422, error: 'Password is required when creating a new user.' };
    }

    const sanitizedPerms = sanitizePermissions(input.permissions);
    const permCheck = this.assertPermissionsWithinParent(actor, sanitizedPerms);
    if (!permCheck.ok) {
      return { ok: false, statusCode: 403, error: permCheck.error };
    }

    if (actor.role === 'admin') {
      const currentChildren = this.getChildUsers(actor.id).length;
      if (currentChildren >= actor.license.maxUsers) {
        return {
          ok: false,
          statusCode: 403,
          error: `User quota full (${currentChildren}/${actor.license.maxUsers}). Request more slots from Root.`,
        };
      }
      const allocatedPool = this.computeAllocatedVehiclesForAdmin(actor.id);
      if (allocatedPool + input.maxVehicles > actor.license.maxVehicles) {
        const remaining = Math.max(0, actor.license.maxVehicles - allocatedPool);
        return {
          ok: false,
          statusCode: 403,
          error: `Only ${remaining} vehicle licenses left in your pool (${actor.license.maxVehicles} max).`,
        };
      }
    }

    const normPhone = normalizePhoneForCountry(input.phone, input.country);
    if (this.hasPhoneConflict(normPhone.dialCode, normPhone.phone)) {
      return { ok: false, statusCode: 409, error: 'Mobile number already registered.' };
    }
    const username = normalizeUsername(input.username);
    if (this.usersByUsername.has(username)) {
      return { ok: false, statusCode: 409, error: 'Username is already in use.' };
    }

    const now = new Date().toISOString();
    const id = `usr_${input.role === 'admin' ? 'adm' : 'flt'}_${randomBytes(5).toString('hex')}`;
    const fleetId = `${input.role === 'admin' ? 'partner' : 'fleet'}_${randomBytes(4).toString('hex')}`;

    const newUser: StoredUser = {
      id,
      username,
      fullName: input.fullName,
      avatar: input.avatar ?? undefined,
      country: normPhone.country,
      dialCode: normPhone.dialCode,
      phone: normPhone.phone,
      fleetName: input.fleetName,
      fleetId,
      role: input.role,
      parentId: actor.id,
      status: input.status,
      planTier: input.role === 'admin' ? 'business' : 'fleet',
      permissions: permCheck.permissions,
      expiresAt: input.expiresAt || undefined,
      mapRegion: input.mapRegion || 'All India',
      speedUnit: input.speedUnit || 'kmh',
      maxUsers: input.role === 'admin' ? Math.max(1, input.maxUsers) : 0,
      maxVehicles: input.maxVehicles,
      licenseHistory: [
        {
          id: `lic_${randomBytes(3).toString('hex')}`,
          createdAt: now,
          issuedDate: now.slice(0, 10),
          licenses: input.maxVehicles,
          rateInr: input.rateInr ?? 149,
          periodicity: input.periodicity || 'Monthly',
          note: input.licenseNote || 'Initial license allocation',
        },
      ],
      createdAt: now,
      passwordHash: hashPassword(input.password),
    };

    this.saveUser(newUser);
    return { ok: true, user: this.toPublicUser(newUser) };
  }

  updateSubUserWizard(
    actor: AuthUser,
    targetUserId: string,
    input: {
      fullName?: string;
      avatar?: string | null;
      fleetName?: string;
      country?: string;
      phone?: string;
      password?: string;
      status?: AccountStatus;
      expiresAt?: string;
      mapRegion?: string;
      speedUnit?: 'kmh' | 'mph';
      permissions?: string[];
      maxUsers?: number;
      maxVehicles?: number;
      rateInr?: number;
      periodicity?: 'Lifetime' | 'Monthly' | 'Yearly';
      licenseNote?: string;
    }
  ): { ok: true; user: AuthUser } | { ok: false; statusCode: number; error: string } {
    const target = this.usersById.get(targetUserId);
    if (!target) {
      return { ok: false, statusCode: 404, error: 'Sub-user not found.' };
    }
    if (target.role === 'root') {
      return { ok: false, statusCode: 403, error: 'Root account cannot be modified here.' };
    }
    const isRoot = actor.role === 'root';
    const isParent = target.parentId === actor.id;
    if (!isRoot && !isParent) {
      return { ok: false, statusCode: 403, error: 'Forbidden: Only parent user can edit this sub-user.' };
    }

    if (input.permissions) {
      const sanitized = sanitizePermissions(input.permissions);
      const check = this.assertPermissionsWithinParent(actor, sanitized);
      if (!check.ok) {
        return { ok: false, statusCode: 403, error: check.error };
      }
      target.permissions = check.permissions;
      if (target.role === 'admin') {
        this.cascadeStripPermissions(target.id, new Set(target.permissions));
      }
    }

    if (input.maxUsers !== undefined && target.role === 'admin') {
      const currentUsers = this.getChildUsers(target.id).length;
      if (input.maxUsers < currentUsers) {
        return {
          ok: false,
          statusCode: 400,
          error: `Admin already manages ${currentUsers} users.`,
        };
      }
      target.maxUsers = input.maxUsers;
    }

    if (input.maxVehicles !== undefined && input.maxVehicles !== target.maxVehicles) {
      if (target.role === 'admin') {
        const allocated = this.computeAllocatedVehiclesForAdmin(target.id);
        if (input.maxVehicles < allocated) {
          return {
            ok: false,
            statusCode: 400,
            error: `Admin already allotted ${allocated} vehicles to sub-users.`,
          };
        }
      } else {
        const activeVeh = this.countFleetVehicles(target.fleetId);
        if (input.maxVehicles < activeVeh) {
          return {
            ok: false,
            statusCode: 400,
            error: `Fleet currently has ${activeVeh} active vehicles.`,
          };
        }
        if (!isRoot && target.parentId) {
          const parent = this.usersById.get(target.parentId);
          if (parent && parent.role === 'admin') {
            const otherSum = this.getChildUsers(parent.id)
              .filter((c) => c.id !== target.id)
              .reduce((sum, c) => sum + c.maxVehicles, 0);
            if (otherSum + input.maxVehicles > parent.maxVehicles) {
              return {
                ok: false,
                statusCode: 403,
                error: `Exceeds your vehicle pool (${parent.maxVehicles} max).`,
              };
            }
          }
        }
      }

      const now = new Date().toISOString();
      target.licenseHistory.unshift({
        id: `lic_${randomBytes(3).toString('hex')}`,
        createdAt: now,
        issuedDate: now.slice(0, 10),
        licenses: input.maxVehicles,
        rateInr: input.rateInr ?? 149,
        periodicity: input.periodicity || 'Monthly',
        note: input.licenseNote || `Updated cap ${target.maxVehicles} -> ${input.maxVehicles}`,
      });
      target.maxVehicles = input.maxVehicles;
    }

    if (input.phone !== undefined) {
      const normPhone = normalizePhoneForCountry(input.phone, input.country || target.country);
      if (this.hasPhoneConflict(normPhone.dialCode, normPhone.phone, target.id)) {
        return { ok: false, statusCode: 409, error: 'Mobile number already registered to another user.' };
      }
      target.country = normPhone.country;
      target.dialCode = normPhone.dialCode;
      target.phone = normPhone.phone;
    }

    if (input.fullName) target.fullName = input.fullName;
    if (input.avatar !== undefined) target.avatar = input.avatar ?? undefined;
    if (input.fleetName) target.fleetName = input.fleetName;
    if (input.password || input.status === 'suspended') {
      for (const [key, session] of sessions) if (session.sub === target.id) sessions.delete(key);
    }
    if (input.password) target.passwordHash = hashPassword(input.password);
    if (input.status) target.status = input.status;
    if (input.expiresAt !== undefined) target.expiresAt = input.expiresAt || undefined;
    if (input.mapRegion) target.mapRegion = input.mapRegion;
    if (input.speedUnit) target.speedUnit = input.speedUnit;

    this.saveUser(target);
    return { ok: true, user: this.toPublicUser(target) };
  }

  removeSubUsers(
    actor: AuthUser,
    userIds: string[]
  ): { ok: true } | { ok: false; statusCode: number; error: string } {
    for (const id of userIds) {
      const target = this.usersById.get(id);
      if (!target || target.role === 'root') continue;
      if (actor.role !== 'root' && target.parentId !== actor.id) {
        return { ok: false, statusCode: 403, error: 'Forbidden: Only parent can delete sub-users.' };
      }
      if (this.getChildUsers(target.id).length > 0) {
        return {
          ok: false,
          statusCode: 400,
          error: `@${target.username} has child fleets. Remove sub-fleets first.`,
        };
      }
      if (this.countFleetVehicles(target.fleetId) > 0) {
        return {
          ok: false,
          statusCode: 400,
          error: `@${target.username} still has active trackers. Move or remove trackers first.`,
        };
      }
      this.usersById.delete(target.id);
      this.usersByUsername.delete(target.username.toLowerCase());
      if (target.phone) {
        this.usersByPhoneKey.delete(`${target.dialCode}${target.phone}`);
      }
    }
    return { ok: true };
  }

  createAdmin(
    actor: AuthUser,
    input: {
      fullName: string;
      username: string;
      country: string;
      phone: string;
      companyName: string;
      password: string;
      maxUsers: number;
      maxVehicles: number;
    }
  ): { ok: true; admin: AuthUser } | { ok: false; statusCode: number; error: string } {
    const res = this.createSubUserWizard(actor, {
      role: 'admin',
      fullName: input.fullName,
      fleetName: input.companyName,
      username: input.username,
      country: input.country,
      phone: input.phone,
      password: input.password,
      status: 'active',
      permissions:
        PERMISSION_TEMPLATES.find((t) => t.id === 'partner_admin')?.keys || ALL_PERMISSIONS,
      maxUsers: input.maxUsers,
      maxVehicles: input.maxVehicles,
    });
    if (!res.ok) return res;
    return { ok: true, admin: res.user };
  }

  createFleetUser(
    actor: AuthUser,
    input: {
      fullName: string;
      username: string;
      country: string;
      phone: string;
      fleetName: string;
      password: string;
      maxVehicles: number;
      planTier?: 'starter' | 'fleet' | 'business';
      parentAdminId?: string;
    }
  ): { ok: true; fleetUser: AuthUser } | { ok: false; statusCode: number; error: string } {
    const cargoPerms =
      PERMISSION_TEMPLATES.find((t) => t.id === 'cargo_fleet')?.keys || ['LIVE_MAP'];
    const allowedPerms =
      actor.role === 'root'
        ? cargoPerms
        : cargoPerms.filter((p) => actor.permissions.includes(p));

    const res = this.createSubUserWizard(actor, {
      role: 'fleet',
      fullName: input.fullName,
      fleetName: input.fleetName,
      username: input.username,
      country: input.country,
      phone: input.phone,
      password: input.password,
      status: 'active',
      permissions: allowedPerms,
      maxUsers: 0,
      maxVehicles: input.maxVehicles,
    });
    if (!res.ok) return res;
    return { ok: true, fleetUser: res.user };
  }

  updateAccountLicense(
    actor: AuthUser,
    targetUserId: string,
    patch: { maxUsers?: number; maxVehicles?: number; status?: AccountStatus }
  ): { ok: true; user: AuthUser } | { ok: false; statusCode: number; error: string } {
    return this.updateSubUserWizard(actor, targetUserId, patch);
  }

  getRootOverview(): {
    summary: {
      totalAdmins: number;
      totalFleets: number;
      totalLicensedCapacity: number;
      totalActiveVehicles: number;
    };
    admins: AuthUser[];
    fleets: AuthUser[];
    vehicles: LicensedVehicle[];
  } {
    const allUsers = Array.from(this.usersById.values()).map((u) => this.toPublicUser(u));
    const admins = allUsers.filter((u) => u.role === 'admin');
    const fleets = allUsers.filter((u) => u.role === 'fleet');
    const vehicles = Array.from(this.vehiclesById.values());

    return {
      summary: {
        totalAdmins: admins.length,
        totalFleets: fleets.length,
        totalLicensedCapacity: fleets.reduce((sum, f) => sum + f.license.maxVehicles, 0),
        totalActiveVehicles: vehicles.filter((v) => v.status === 'active').length,
      },
      admins,
      fleets,
      vehicles,
    };
  }

  getAdminOverview(adminId: string): {
    admin: AuthUser;
    fleets: AuthUser[];
    vehicles: LicensedVehicle[];
  } | null {
    const admin = this.usersById.get(adminId);
    if (!admin) return null;
    const fleets = this.getChildUsers(adminId).map((u) => this.toPublicUser(u));
    const fleetIds = new Set(fleets.map((f) => f.fleetId));
    const vehicles = Array.from(this.vehiclesById.values()).filter((v) => fleetIds.has(v.fleetId));
    return {
      admin: this.toPublicUser(admin),
      fleets,
      vehicles,
    };
  }

  listVehiclesForActor(actor: AuthUser): {
    ownerLicense: { usedVehicles: number; maxVehicles: number };
    vehicles: LicensedVehicle[];
  } {
    const allVehicles = Array.from(this.vehiclesById.values());
    if (actor.role === 'root') {
      return {
        ownerLicense: {
          usedVehicles: allVehicles.length,
          maxVehicles: actor.license.maxVehicles,
        },
        vehicles: allVehicles,
      };
    }

    if (actor.role === 'admin') {
      const childFleetIds = new Set(this.getChildUsers(actor.id).map((u) => u.fleetId));
      const vehicles = allVehicles.filter((v) => childFleetIds.has(v.fleetId));
      return {
        ownerLicense: {
          usedVehicles: actor.license.usedVehicles,
          maxVehicles: actor.license.maxVehicles,
        },
        vehicles,
      };
    }

    const vehicles = allVehicles.filter((v) => v.fleetId === actor.fleetId);
    return {
      ownerLicense: {
        usedVehicles: vehicles.filter((v) => v.status === 'active').length,
        maxVehicles: actor.license.maxVehicles,
      },
      vehicles,
    };
  }

  addVehicle(
    actor: AuthUser,
    input: {
      registrationNumber: string;
      vehicleLabel: string;
      driverName: string;
      driverPhone?: string;
      iconId?: string;
      targetFleetId?: string;
    }
  ): { ok: true; vehicle: LicensedVehicle } | { ok: false; statusCode: number; error: string } {
    let targetOwner: StoredUser | undefined;

    if (input.targetFleetId && (actor.role === 'root' || actor.role === 'admin')) {
      for (const u of this.usersById.values()) {
        if (u.fleetId === input.targetFleetId) {
          targetOwner = u;
          break;
        }
      }
      if (!targetOwner) {
        return { ok: false, statusCode: 404, error: 'Target fleet not found.' };
      }
      if (actor.role === 'admin' && targetOwner.parentId !== actor.id) {
        return { ok: false, statusCode: 403, error: 'You do not manage that fleet.' };
      }
    } else {
      targetOwner = this.usersById.get(actor.id);
    }

    if (!targetOwner) {
      return { ok: false, statusCode: 404, error: 'Account not found.' };
    }

    const used = this.countFleetVehicles(targetOwner.fleetId);
    if (used >= targetOwner.maxVehicles) {
      return {
        ok: false,
        statusCode: 403,
        error: `Vehicle license limit reached (${used}/${targetOwner.maxVehicles} used). Upgrade license limit to add another vehicle.`,
      };
    }

    for (const v of this.vehiclesById.values()) {
      if (v.registrationNumber === input.registrationNumber && v.fleetId === targetOwner.fleetId) {
        return {
          ok: false,
          statusCode: 409,
          error: `${input.registrationNumber} is already registered in this fleet.`,
        };
      }
    }

    const vehicleId = `veh_${randomBytes(4).toString('hex')}`;
    const vehicle: LicensedVehicle = {
      vehicleId,
      fleetId: targetOwner.fleetId,
      fleetName: targetOwner.fleetName,
      ownerUserId: targetOwner.id,
      registrationNumber: input.registrationNumber,
      vehicleLabel: input.vehicleLabel,
      driverName: input.driverName,
      driverPhone: input.driverPhone || '',
      iconId: input.iconId || 'truck',
      pairingCode: '',
      status: 'active',
      createdAt: new Date().toISOString(),
    };

    this.vehiclesById.set(vehicleId, vehicle);
    telemetryStore.registerVehicle({
      vehicleId: vehicle.vehicleId,
      fleetId: vehicle.fleetId,
      registrationNumber: vehicle.registrationNumber,
      vehicleLabel: vehicle.vehicleLabel,
      driverName: vehicle.driverName,
    });

    return { ok: true, vehicle };
  }

  moveVehicles(
    actor: AuthUser,
    vehicleIds: string[],
    targetFleetId: string
  ): { ok: true; moved: number } | { ok: false; statusCode: number; error: string } {
    if (actor.role !== 'root' && actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only Root or Admin can move trackers between fleets.' };
    }

    let targetOwner: StoredUser | undefined;
    for (const u of this.usersById.values()) {
      if (u.fleetId === targetFleetId) {
        targetOwner = u;
        break;
      }
    }
    if (!targetOwner) {
      return { ok: false, statusCode: 404, error: 'Target user fleet not found.' };
    }
    if (actor.role === 'admin' && targetOwner.parentId !== actor.id) {
      return { ok: false, statusCode: 403, error: 'Target fleet is outside your parent account.' };
    }

    const currentTargetCount = this.countFleetVehicles(targetOwner.fleetId);
    if (currentTargetCount + vehicleIds.length > targetOwner.maxVehicles) {
      return {
        ok: false,
        statusCode: 403,
        error: `Target fleet "${targetOwner.fleetName}" only has ${Math.max(
          0,
          targetOwner.maxVehicles - currentTargetCount
        )} free license slot(s).`,
      };
    }

    let moved = 0;
    for (const vid of vehicleIds) {
      const v = this.vehiclesById.get(vid);
      if (!v) continue;
      const prevOwner = this.usersById.get(v.ownerUserId);
      if (actor.role === 'admin' && prevOwner?.parentId !== actor.id) {
        return { ok: false, statusCode: 403, error: 'Cannot move trackers outside your subtree.' };
      }
      if (v.fleetId !== targetOwner.fleetId) {
        telemetryStore.removeVehicle(vid);
        telemetryStore.registerVehicle({ ...v, fleetId: targetOwner.fleetId });
      }
      v.fleetId = targetOwner.fleetId;
      v.fleetName = targetOwner.fleetName;
      v.ownerUserId = targetOwner.id;
      moved++;
    }

    return { ok: true, moved };
  }

  updateVehicle(
    actor: AuthUser,
    vehicleId: string,
    patch: { status?: 'active' | 'inactive'; vehicleLabel?: string; driverName?: string; iconId?: string }
  ): { ok: true; vehicle: LicensedVehicle } | { ok: false; statusCode: number; error: string } {
    const vehicle = this.vehiclesById.get(vehicleId);
    if (!vehicle) {
      return { ok: false, statusCode: 404, error: 'Vehicle not found.' };
    }

    const owner = this.usersById.get(vehicle.ownerUserId);
    const allowed =
      actor.role === 'root' ||
      vehicle.fleetId === actor.fleetId ||
      (actor.role === 'admin' && owner?.parentId === actor.id);

    if (!allowed) {
      return { ok: false, statusCode: 403, error: 'Permission denied to update this vehicle.' };
    }

    if (patch.status) vehicle.status = patch.status;
    if (patch.vehicleLabel) vehicle.vehicleLabel = patch.vehicleLabel;
    if (patch.driverName !== undefined) vehicle.driverName = patch.driverName;
    if (patch.iconId) vehicle.iconId = patch.iconId;

    return { ok: true, vehicle };
  }

  removeVehicle(
    actor: AuthUser,
    vehicleId: string
  ): { ok: true } | { ok: false; statusCode: number; error: string } {
    const vehicle = this.vehiclesById.get(vehicleId);
    if (!vehicle) {
      return { ok: false, statusCode: 404, error: 'Vehicle not found.' };
    }

    const owner = this.usersById.get(vehicle.ownerUserId);
    const allowed =
      actor.role === 'root' ||
      vehicle.fleetId === actor.fleetId ||
      (actor.role === 'admin' && owner?.parentId === actor.id);

    if (!allowed) {
      return { ok: false, statusCode: 403, error: 'Permission denied to remove this vehicle.' };
    }

    this.vehiclesById.delete(vehicleId);
    telemetryStore.removeVehicle(vehicleId);
    return { ok: true };
  }
}

export const authStore = new AuthStore();
