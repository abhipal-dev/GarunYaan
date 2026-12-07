import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { AccountStatus, AuthUser, LicensedVehicle, UserRole } from '../../../shared/types.js';
import { normalizePhoneForCountry } from '../schemas/auth.schema.js';
import { telemetryStore } from './telemetryStore.js';

interface StoredUser {
  id: string;
  username: string;
  fullName: string;
  country: string;
  dialCode: string;
  phone: string;
  fleetName: string;
  fleetId: string;
  role: UserRole;
  parentId?: string;
  status: AccountStatus;
  planTier: 'starter' | 'fleet' | 'business';
  maxUsers: number;
  maxVehicles: number;
  createdAt: string;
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

function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

function generatePairingCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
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

class AuthStore {
  private usersById = new Map<string, StoredUser>();
  private usersByPhoneKey = new Map<string, StoredUser>();
  private usersByUsername = new Map<string, StoredUser>();
  private vehiclesById = new Map<string, LicensedVehicle>();

  constructor() {
    const now = new Date().toISOString();

    // 1. Root Super-Owner Account (username "root" or saved mobile)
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
      maxUsers: 1000,
      maxVehicles: 50000,
      createdAt: now,
      passwordHash: hashPassword('root1234'),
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
      maxUsers: 10,
      maxVehicles: 40,
      createdAt: now,
      passwordHash: hashPassword('admin1234'),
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
      maxUsers: 0,
      maxVehicles: 5,
      createdAt: now,
      passwordHash: hashPassword('demo1234'),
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
      pairingCode: '482910',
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
      pairingCode: '739204',
      status: 'active',
      createdAt: now,
    });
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

  private hasPhoneConflict(dialCode: string, phone: string): boolean {
    if (!phone) return false;
    return this.usersByPhoneKey.has(`${dialCode}${phone}`);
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

  toPublicUser(user: StoredUser): AuthUser {
    let usedUsers = 0;
    let usedVehicles = 0;

    if (user.role === 'root') {
      usedUsers = Array.from(this.usersById.values()).filter((u) => u.role === 'admin' || u.role === 'fleet').length;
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
      country: user.country,
      dialCode: user.dialCode,
      phone: user.phone,
      fleetName: user.fleetName,
      fleetId: user.fleetId,
      role: user.role,
      parentId: user.parentId,
      status: user.status,
      planTier: user.planTier,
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
    const clean = baseRaw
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
      maxUsers: 0,
      maxVehicles: 1,
      createdAt: new Date().toISOString(),
      passwordHash: hashPassword(input.password),
    };

    this.saveUser(newUser);
    const publicUser = this.toPublicUser(newUser);
    return { ok: true, token: signToken(publicUser), user: publicUser };
  }

  login(identifier: string, password: string): {
    ok: true;
    token: string;
    user: AuthUser;
  } | { ok: false; error: string } {
    const cleanedPhone = identifier.trim().replace(/[\s()-]/g, '');
    let user = this.usersByUsername.get(normalizeUsername(identifier));

    if (!user && /^\+?\d{6,16}$/.test(cleanedPhone)) {
      user =
        this.usersByPhoneKey.get(cleanedPhone) ||
        this.usersByPhoneKey.get(cleanedPhone.replace(/^\+/, '')) ||
        this.usersByPhoneKey.get(`+91${cleanedPhone.replace(/^91/, '')}`);
    }

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return { ok: false, error: 'Invalid username / mobile number or password.' };
    }

    if (user.status === 'suspended') {
      return { ok: false, error: 'This account is suspended. Contact your GarunYaan administrator.' };
    }

    const publicUser = this.toPublicUser(user);
    return { ok: true, token: signToken(publicUser), user: publicUser };
  }

  getUserFromToken(token: string): AuthUser | null {
    const decoded = verifySignedToken(token);
    if (!decoded) return null;
    const user = this.usersById.get(decoded.sub);
    if (!user || user.status === 'suspended') return null;
    return this.toPublicUser(user);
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
    if (actor.role !== 'root') {
      return { ok: false, statusCode: 403, error: 'Only Root can create Admin accounts.' };
    }
    const normPhone = normalizePhoneForCountry(input.phone, input.country);
    if (this.hasPhoneConflict(normPhone.dialCode, normPhone.phone)) {
      return { ok: false, statusCode: 409, error: 'Mobile number already registered.' };
    }
    const username = normalizeUsername(input.username);
    if (this.usersByUsername.has(username)) {
      return { ok: false, statusCode: 409, error: 'Username is already in use.' };
    }

    const admin: StoredUser = {
      id: `usr_adm_${randomBytes(5).toString('hex')}`,
      username,
      fullName: input.fullName,
      country: normPhone.country,
      dialCode: normPhone.dialCode,
      phone: normPhone.phone,
      fleetName: input.companyName,
      fleetId: `partner_${randomBytes(4).toString('hex')}`,
      role: 'admin',
      parentId: actor.id,
      status: 'active',
      planTier: 'business',
      maxUsers: input.maxUsers,
      maxVehicles: input.maxVehicles,
      createdAt: new Date().toISOString(),
      passwordHash: hashPassword(input.password),
    };

    this.saveUser(admin);
    return { ok: true, admin: this.toPublicUser(admin) };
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
    if (actor.role !== 'root' && actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only Root or Admin can provision fleet users.' };
    }

    const ownerAdminId =
      actor.role === 'root' && input.parentAdminId ? input.parentAdminId : actor.id;
    const ownerAdmin = this.usersById.get(ownerAdminId);
    if (!ownerAdmin) {
      return { ok: false, statusCode: 404, error: 'Parent Admin account not found.' };
    }

    if (ownerAdmin.role === 'admin') {
      const currentChildren = this.getChildUsers(ownerAdmin.id).length;
      if (currentChildren >= ownerAdmin.maxUsers) {
        return {
          ok: false,
          statusCode: 403,
          error: `User license quota full (${currentChildren}/${ownerAdmin.maxUsers}). Request more user slots from Root.`,
        };
      }
      const allocatedPool = this.computeAllocatedVehiclesForAdmin(ownerAdmin.id);
      if (allocatedPool + input.maxVehicles > ownerAdmin.maxVehicles) {
        const remaining = Math.max(0, ownerAdmin.maxVehicles - allocatedPool);
        return {
          ok: false,
          statusCode: 403,
          error: `Not enough vehicle licenses left in Admin pool (${remaining} remaining out of ${ownerAdmin.maxVehicles}).`,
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

    const fleetUser: StoredUser = {
      id: `usr_flt_${randomBytes(5).toString('hex')}`,
      username,
      fullName: input.fullName,
      country: normPhone.country,
      dialCode: normPhone.dialCode,
      phone: normPhone.phone,
      fleetName: input.fleetName,
      fleetId: `fleet_${randomBytes(4).toString('hex')}`,
      role: 'fleet',
      parentId: ownerAdmin.id,
      status: 'active',
      planTier: input.planTier || 'fleet',
      maxUsers: 0,
      maxVehicles: input.maxVehicles,
      createdAt: new Date().toISOString(),
      passwordHash: hashPassword(input.password),
    };

    this.saveUser(fleetUser);
    return { ok: true, fleetUser: this.toPublicUser(fleetUser) };
  }

  updateAccountLicense(
    actor: AuthUser,
    targetUserId: string,
    patch: { maxUsers?: number; maxVehicles?: number; status?: AccountStatus }
  ): { ok: true; user: AuthUser } | { ok: false; statusCode: number; error: string } {
    const target = this.usersById.get(targetUserId);
    if (!target) {
      return { ok: false, statusCode: 404, error: 'Account not found.' };
    }
    if (target.role === 'root') {
      return { ok: false, statusCode: 403, error: 'Root license limits cannot be restricted.' };
    }

    const isRoot = actor.role === 'root';
    const isOwningAdmin = actor.role === 'admin' && target.parentId === actor.id;
    if (!isRoot && !isOwningAdmin) {
      return { ok: false, statusCode: 403, error: 'Permission denied to modify this license.' };
    }

    if (patch.maxUsers !== undefined && target.role === 'admin') {
      const currentUsers = this.getChildUsers(target.id).length;
      if (patch.maxUsers < currentUsers) {
        return {
          ok: false,
          statusCode: 400,
          error: `Admin already manages ${currentUsers} users. Cannot lower limit below active count.`,
        };
      }
      target.maxUsers = patch.maxUsers;
    }

    if (patch.maxVehicles !== undefined) {
      if (target.role === 'admin') {
        const allocated = this.computeAllocatedVehiclesForAdmin(target.id);
        if (patch.maxVehicles < allocated) {
          return {
            ok: false,
            statusCode: 400,
            error: `Admin already allotted ${allocated} vehicle licenses to fleets. Lower fleet limits first.`,
          };
        }
      } else if (target.role === 'fleet') {
        const activeVeh = this.countFleetVehicles(target.fleetId);
        if (patch.maxVehicles < activeVeh) {
          return {
            ok: false,
            statusCode: 400,
            error: `Fleet already has ${activeVeh} active vehicles. Remove vehicles before lowering license limit.`,
          };
        }
        if (!isRoot && target.parentId) {
          const parentAdmin = this.usersById.get(target.parentId);
          if (parentAdmin && parentAdmin.role === 'admin') {
            const otherAllocated = this.getChildUsers(parentAdmin.id)
              .filter((c) => c.id !== target.id)
              .reduce((sum, c) => sum + c.maxVehicles, 0);
            if (otherAllocated + patch.maxVehicles > parentAdmin.maxVehicles) {
              return {
                ok: false,
                statusCode: 403,
                error: `Exceeds Admin vehicle license pool (${parentAdmin.maxVehicles} max).`,
              };
            }
          }
        }
      }
      target.maxVehicles = patch.maxVehicles;
    }

    if (patch.status !== undefined) {
      target.status = patch.status;
    }

    return { ok: true, user: this.toPublicUser(target) };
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
      pairingCode: generatePairingCode(),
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

  updateVehicle(
    actor: AuthUser,
    vehicleId: string,
    patch: { status?: 'active' | 'inactive'; vehicleLabel?: string; driverName?: string }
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
    if (patch.driverName) vehicle.driverName = patch.driverName;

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
