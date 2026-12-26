import { paired } from '../services/devices.js';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { AuthUser } from '../../../shared/types.js';
import {
  createAdminSchema,
  createFleetUserSchema,
  createVehicleSchema,
  deleteUsersSchema,
  moveVehiclesSchema,
  saveSubUserSchema,
  updateLicenseSchema,
} from '../schemas/auth.schema.js';
import { authStore } from '../services/authStore.js';
import { auditStore } from '../services/auditStore.js';

function getAuthenticatedActor(request: FastifyRequest): AuthUser | null {
  const authHeader = request.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  return token ? authStore.getUserFromToken(token) : null;
}

/**
 * Root & Admin licensing management + Fleet vehicle license enforcement routes.
 */
export async function registerLicensingRoutes(app: FastifyInstance): Promise<void> {
  // Root platform summary + all admins, fleets, and vehicles
  app.get('/v1/root/overview', async (request, reply) => {
    const actor = getAuthenticatedActor(request);
    if (!actor) return reply.status(401).send({ error: 'Unauthorized' });
    if (actor.role !== 'root') {
      return reply.status(403).send({ error: 'Root access required.' });
    }
    return reply.status(200).send(authStore.getRootOverview());
  });

  // Root creates an Admin partner with user & vehicle license quotas
  app.post('/v1/root/admins', async (request, reply) => {
    const actor = getAuthenticatedActor(request);
    if (!actor) return reply.status(401).send({ error: 'Unauthorized' });

    const parsed = createAdminSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(422).send({ error: parsed.error.issues[0]?.message || 'Invalid admin details' });
    }

    const res = authStore.createAdmin(actor, parsed.data);
    if (!res.ok) {
      return reply.status(res.statusCode).send({ error: res.error });
    }
    auditStore.record({
      actor: actor.username,
      action: 'Admin created',
      target: `@${res.admin.username}`,
      details: `${res.admin.fleetName} (${res.admin.license.maxVehicles} vehicles)`,
    });
    return reply.status(201).send({ admin: res.admin });
  });

  // Root or Admin updates license caps / suspension status on an account
  app.patch<{ Params: { userId: string } }>('/v1/licenses/:userId', async (request, reply) => {
    const actor = getAuthenticatedActor(request);
    if (!actor) return reply.status(401).send({ error: 'Unauthorized' });

    const parsed = updateLicenseSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(422).send({ error: parsed.error.issues[0]?.message || 'Invalid license update' });
    }

    const res = authStore.updateAccountLicense(actor, request.params.userId, parsed.data);
    if (!res.ok) {
      return reply.status(res.statusCode).send({ error: res.error });
    }
    auditStore.record({
      actor: actor.username,
      action: 'License updated',
      target: `@${res.user.username}`,
      details: `${res.user.status} · ${res.user.license.maxVehicles} vehicles`,
    });
    return reply.status(200).send({ user: res.user });
  });

  // Admin portal overview (own pool quota + child fleets + vehicles)
  app.get('/v1/admin/overview', async (request, reply) => {
    const actor = getAuthenticatedActor(request);
    if (!actor) return reply.status(401).send({ error: 'Unauthorized' });
    if (actor.role !== 'admin' && actor.role !== 'root') {
      return reply.status(403).send({ error: 'Admin access required.' });
    }
    const overview = authStore.getAdminOverview(actor.id);
    if (!overview) return reply.status(404).send({ error: 'Admin profile not found.' });
    return reply.status(200).send(overview);
  });

  // Root or Admin creates a customer Fleet/User with vehicle license cap
  app.post('/v1/fleets/users', async (request, reply) => {
    const actor = getAuthenticatedActor(request);
    if (!actor) return reply.status(401).send({ error: 'Unauthorized' });

    const parsed = createFleetUserSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(422).send({ error: parsed.error.issues[0]?.message || 'Invalid fleet user fields' });
    }

    const res = authStore.createFleetUser(actor, parsed.data);
    if (!res.ok) {
      return reply.status(res.statusCode).send({ error: res.error });
    }
    auditStore.record({
      actor: actor.username,
      action: 'Fleet user created',
      target: `@${res.fleetUser.username}`,
      details: res.fleetUser.fleetName,
    });
    return reply.status(201).send({ fleetUser: res.fleetUser });
  });

  // Authenticated vehicle license registry (enforces maxVehicles per fleet)
  app.get('/v1/vehicles', async (request, reply) => {
    const actor = getAuthenticatedActor(request);
    if (!actor) return reply.status(401).send({ error: 'Unauthorized' });
    const result = authStore.listVehiclesForActor(actor);
    return { ...result, vehicles: result.vehicles.map(v => ({ ...v, paired: paired(v.vehicleId) })) };
  });

  app.post('/v1/vehicles', async (request, reply) => {
    const actor = getAuthenticatedActor(request);
    if (!actor) return reply.status(401).send({ error: 'Unauthorized' });

    const parsed = createVehicleSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(422).send({ error: parsed.error.issues[0]?.message || 'Invalid vehicle details' });
    }

    const res = authStore.addVehicle(actor, parsed.data);
    if (!res.ok) {
      return reply.status(res.statusCode).send({ error: res.error });
    }
    auditStore.record({
      actor: actor.username,
      action: 'Tracker added',
      target: res.vehicle.registrationNumber,
      details: `${res.vehicle.vehicleLabel} (${res.vehicle.fleetName})`,
    });
    return reply.status(201).send({ vehicle: res.vehicle });
  });

  app.patch<{
    Params: { vehicleId: string };
    Body: { status?: 'active' | 'inactive'; vehicleLabel?: string; driverName?: string; iconId?: string };
  }>('/v1/vehicles/:vehicleId', async (request, reply) => {
    const actor = getAuthenticatedActor(request);
    if (!actor) return reply.status(401).send({ error: 'Unauthorized' });

    const res = authStore.updateVehicle(actor, request.params.vehicleId, request.body || {});
    if (!res.ok) {
      return reply.status(res.statusCode).send({ error: res.error });
    }
    auditStore.record({
      actor: actor.username,
      action: 'Tracker updated',
      target: res.vehicle.registrationNumber,
      details: Object.keys(request.body || {}).join(', ') || 'updated',
    });
    return reply.status(200).send({ vehicle: res.vehicle });
  });

  // Parent-scoped sub-user endpoints (enforces parentId ownership & permission ceiling)
  app.get('/v1/users', async (request, reply) => {
    const actor = getAuthenticatedActor(request);
    if (!actor) return reply.status(401).send({ error: 'Unauthorized' });
    return reply.status(200).send({
      users: authStore.getSubUsersForActor(actor),
      actorPermissions: actor.permissions,
      actorLicense: actor.license,
    });
  });

  app.post('/v1/users', async (request, reply) => {
    const actor = getAuthenticatedActor(request);
    if (!actor) return reply.status(401).send({ error: 'Unauthorized' });

    const parsed = saveSubUserSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(422).send({ error: parsed.error.issues[0]?.message || 'Invalid user details' });
    }

    const res = authStore.createSubUserWizard(actor, parsed.data);
    if (!res.ok) return reply.status(res.statusCode).send({ error: res.error });
    auditStore.record({
      actor: actor.username,
      action: 'User created',
      target: `@${res.user.username}`,
      details: `${res.user.role} · ${res.user.fleetName}`,
    });
    return reply.status(201).send({ user: res.user });
  });

  app.patch<{ Params: { userId: string } }>('/v1/users/:userId', async (request, reply) => {
    const actor = getAuthenticatedActor(request);
    if (!actor) return reply.status(401).send({ error: 'Unauthorized' });

    const parsed = saveSubUserSchema.partial().safeParse(request.body);
    if (!parsed.success) {
      return reply.status(422).send({ error: parsed.error.issues[0]?.message || 'Invalid user update' });
    }

    const res = authStore.updateSubUserWizard(actor, request.params.userId, parsed.data);
    if (!res.ok) return reply.status(res.statusCode).send({ error: res.error });
    auditStore.record({
      actor: actor.username,
      action: 'User updated',
      target: `@${res.user.username}`,
      details: Object.keys(parsed.data).join(', ') || res.user.status,
    });
    return reply.status(200).send({ user: res.user });
  });

  app.delete('/v1/users', async (request, reply) => {
    const actor = getAuthenticatedActor(request);
    if (!actor) return reply.status(401).send({ error: 'Unauthorized' });

    const parsed = deleteUsersSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(422).send({ error: 'Select at least one user to remove.' });
    }

    const res = authStore.removeSubUsers(actor, parsed.data.userIds);
    if (!res.ok) return reply.status(res.statusCode).send({ error: res.error });
    auditStore.record({
      actor: actor.username,
      action: 'Users deleted',
      target: `${parsed.data.userIds.length} account(s)`,
    });
    return reply.status(200).send({ status: 'removed' });
  });

  app.post('/v1/vehicles/move', async (request, reply) => {
    const actor = getAuthenticatedActor(request);
    if (!actor) return reply.status(401).send({ error: 'Unauthorized' });

    const parsed = moveVehiclesSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(422).send({ error: 'Select tracker(s) and a target user fleet.' });
    }

    const res = authStore.moveVehicles(actor, parsed.data.vehicleIds, parsed.data.targetFleetId);
    if (!res.ok) return reply.status(res.statusCode).send({ error: res.error });
    auditStore.record({
      actor: actor.username,
      action: 'Trackers moved',
      target: `${res.moved} tracker(s)`,
      details: `Fleet ${parsed.data.targetFleetId}`,
    });
    return reply.status(200).send({ moved: res.moved });
  });

  app.delete<{ Params: { vehicleId: string } }>('/v1/vehicles/:vehicleId', async (request, reply) => {
    const actor = getAuthenticatedActor(request);
    if (!actor) return reply.status(401).send({ error: 'Unauthorized' });

    const res = authStore.removeVehicle(actor, request.params.vehicleId);
    if (!res.ok) {
      return reply.status(res.statusCode).send({ error: res.error });
    }
    auditStore.record({
      actor: actor.username,
      action: 'Tracker deleted',
      target: request.params.vehicleId,
    });
    return reply.status(200).send({ status: 'removed' });
  });
}
