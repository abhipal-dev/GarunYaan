import { drive, routeIds, routeNames } from '../../../shared/simulation.js';
import { z } from 'zod';
import type { VehicleLiveState } from '../../../shared/types.js';
import type { FastifyInstance } from 'fastify';
import { telemetryBatchSchema } from '../schemas/telemetry.schema.js';
import { telemetryStore } from '../services/telemetryStore.js';
import { liveHub } from '../ws/liveHub.js';

import { validDevice, paired } from '../services/devices.js';
import { authStore } from '../services/authStore.js';

function allowedIds(token: string) {
  const actor = token && authStore.getUserFromToken(token);
  if (!actor) return null;
  return new Set(authStore.listVehiclesForActor(actor).vehicles
    .filter(v => v.status === 'active').map(v => v.vehicleId));
}

function scope(header?: string) {
  return header?.startsWith('Bearer ') ? allowedIds(header.slice(7)) : null;
}

/**
 * Telemetry ingestion, route history, and live WebSocket routes.
 */
export async function registerTelemetryRoutes(app: FastifyInstance): Promise<void> {
  app.get('/v1/health', async () => {
    return { status: 'ok', service: 'garunyaan-backend', timestamp: new Date().toISOString() };
  });

  // Ephemeral per-account demo, never enters the vehicle or route stores.
  const simulations = new Map<string, VehicleLiveState>();
  const simulation = z.object({route:z.enum(routeIds).default('agra'),vehicleId:z.string().min(1).max(64).optional(),seconds:z.number().int().min(0).max(1e9),speed:z.union([z.literal(0),z.literal(45),z.literal(90)])});
  app.route({
    method: ['GET','POST'], url: '/v1/simulation',
    async handler(request, reply) {
      const auth = request.headers.authorization;
      const user = auth?.startsWith('Bearer ') && authStore.getUserFromToken(auth.slice(7));
      if (!user || user.role !== 'fleet') return reply.code(403).send({error:'Fleet login required'});
      const now = Date.now();
      for (const [id, v] of simulations) {
        if (now - Date.parse(v.lastSeenAt) > 8000) simulations.delete(id);
      }
      const vehicles = authStore.listVehiclesForActor(user).vehicles.filter(v => v.status === 'active');
      const previous = simulations.get(user.id);
      if (previous && previous.vehicleId !== 'demo' && !vehicles.some(v => 'demo:'+v.vehicleId === previous.vehicleId)) simulations.delete(user.id);
      if (request.method === 'POST') {
        const data = simulation.safeParse(request.body);
        if (!data.success) return reply.code(422).send({error:'Invalid simulation'});
        const {seconds,speed,vehicleId} = data.data;
        const target = vehicles.find(v => v.vehicleId === vehicleId);
        if (vehicleId && !target) return reply.code(403).send({error:'Tracker unavailable'});
        const {point} = drive(data.data.route,seconds);
        simulations.set(user.id, {
          vehicleId:target ? 'demo:'+target.vehicleId : 'demo', fleetId:user.fleetId,
          registrationNumber:target?.registrationNumber ?? 'DEMO 01',
          vehicleLabel:(target?.vehicleLabel || 'Demo')+' / '+routeNames[data.data.route],
          driverName:'', ...point, speedKmh:speed, isMock:true, onDuty:true,
          status:speed ? 'moving':'idle', lastSeenAt:new Date(now).toISOString(),
          batteryPct:82, isCharging:false, accuracyM:4, altitudeM:170,
        });
      }
      return {vehicle: simulations.get(user.id) ?? null};
    }
  });

  // Phone-as-Tracker batch GPS upload endpoint
  app.post('/v1/telemetry/batch', async (request, reply) => {
    const parsed = telemetryBatchSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(422).send({
        error: 'Validation failed',
        issues: parsed.error.flatten(),
      });
    }

    const { vehicleId, deviceId, points } = parsed.data;
    const demo = vehicleId === 'veh_up80_101' && deviceId === 'sim_android_up80' &&
      !paired(vehicleId) && !request.headers.origin && process.env.NODE_ENV !== 'production' &&
      ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(request.ip) &&
      authStore.vehicle(vehicleId)?.fleetId === 'fleet_agra_01' &&
      authStore.vehicle(vehicleId)?.status === 'active' && points.every(p => p.isMock);
    if ((!demo && !validDevice(vehicleId, deviceId, request.headers.authorization)) ||
        !points.every(p => p.vehicleId === vehicleId && p.deviceId === deviceId)) {
      return reply.status(403).send({ error: 'Device is not paired with this vehicle' });
    }
    const result = telemetryStore.ingestBatch(vehicleId, points);

    if (result.latest && !app.hasDecorator('persistentTracking')) {
      liveHub.broadcastVehicleUpdate(result.latest);
    }

    return reply.status(200).send({
      status: 'ok',
      accepted: result.accepted,
      rejectedIds: result.rejectedIds,
      acknowledged: points.map(p => p.clientPointId).filter(id => !result.rejectedIds.includes(id)),
      rejected: result.rejected,
      duplicates: result.duplicates,
      latest: result.latest,
    });
  });

  // Fetch all live vehicle positions for a fleet
  app.get('/v1/vehicles/live', async (request, reply) => {
    const ids = scope(request.headers.authorization);
    if (!ids) return reply.status(401).send({ error: 'Unauthorized' });
    return { vehicles: telemetryStore.getLiveVehicles().filter(v => ids.has(v.vehicleId)) };
  });

  app.get<{ Params: { vehicleId: string } }>('/v1/vehicles/:vehicleId/route', async (request, reply) => {
    const ids = scope(request.headers.authorization);
    if (!ids) return reply.status(401).send({ error: 'Unauthorized' });
    const { vehicleId } = request.params;
    if (!ids.has(vehicleId)) return reply.status(403).send({ error: 'Forbidden' });
    return { vehicleId, points: telemetryStore.getVehicleRoute(vehicleId) };
  });

  app.get('/ws/live', { websocket: true }, (socket, request) => {
    const timeout = setTimeout(() => socket.close(1008), 5000);
    socket.once('close', () => clearTimeout(timeout));
    socket.once('message', data => {
      clearTimeout(timeout);
      const token = request.headers.authorization?.slice(7) || data.toString();
      const actor = authStore.getUserFromToken(token);
      if (!actor) return socket.close(1008);
      const unsubscribe = liveHub.subscribe(actor.fleetId, socket, id => {
        const ids = allowedIds(token);
        if (!ids) socket.close(1008);
        return ids?.has(id) ?? false;
      });
      socket.once('close', unsubscribe);
    });
  });
}
