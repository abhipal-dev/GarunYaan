import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { AuthUser } from '../../../shared/types.js';
import { authStore } from '../services/authStore.js';
import { mapOverlayStore } from '../services/mapOverlayStore.js';
import { telemetryStore } from '../services/telemetryStore.js';

const landmarkSchema = z.object({
  name: z.string().trim().min(2, 'Enter a landmark name').max(60),
  iconId: z.string().trim().max(40).default('warehouse'),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  notes: z.string().trim().max(160).optional(),
});

const geofenceSchema = z.object({
  name: z.string().trim().min(2, 'Enter a geofence name').max(60),
  iconId: z.string().trim().max(40).default('zone'),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radiusM: z.coerce.number().min(50).max(50000).default(500),
});

function getActor(request: FastifyRequest): AuthUser | null {
  const token = request.headers.authorization?.startsWith('Bearer ')
    ? request.headers.authorization.slice(7)
    : '';
  return token ? authStore.getUserFromToken(token) : null;
}

export async function registerMapOverlayRoutes(app: FastifyInstance): Promise<void> {
  app.get('/v1/landmarks', async (request, reply) => {
    const actor = getActor(request);
    if (!actor) return reply.status(401).send({ error: 'Unauthorized' });
    return { landmarks: mapOverlayStore.listLandmarks(actor) };
  });

  app.post('/v1/landmarks', async (request, reply) => {
    const actor = getActor(request);
    if (!actor) return reply.status(401).send({ error: 'Unauthorized' });
    const parsed = landmarkSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(422).send({ error: parsed.error.issues[0]?.message || 'Invalid landmark' });
    }
    const landmark = mapOverlayStore.addLandmark(actor, parsed.data);
    return reply.status(201).send({ landmark });
  });

  app.delete<{ Params: { id: string } }>('/v1/landmarks/:id', async (request, reply) => {
    const actor = getActor(request);
    if (!actor) return reply.status(401).send({ error: 'Unauthorized' });
    const res = mapOverlayStore.removeLandmark(actor, request.params.id);
    if (!res.ok) return reply.status(res.statusCode).send({ error: res.error });
    return { status: 'removed' };
  });

  app.get('/v1/geofences', async (request, reply) => {
    const actor = getActor(request);
    if (!actor) return reply.status(401).send({ error: 'Unauthorized' });
    return { geofences: mapOverlayStore.listGeofences(actor) };
  });

  app.post('/v1/geofences', async (request, reply) => {
    const actor = getActor(request);
    if (!actor) return reply.status(401).send({ error: 'Unauthorized' });
    const parsed = geofenceSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(422).send({ error: parsed.error.issues[0]?.message || 'Invalid geofence' });
    }
    const geofence = mapOverlayStore.addGeofence(actor, parsed.data);
    return reply.status(201).send({ geofence });
  });

  app.delete<{ Params: { id: string } }>('/v1/geofences/:id', async (request, reply) => {
    const actor = getActor(request);
    if (!actor) return reply.status(401).send({ error: 'Unauthorized' });
    const res = mapOverlayStore.removeGeofence(actor, request.params.id);
    if (!res.ok) return reply.status(res.statusCode).send({ error: res.error });
    return { status: 'removed' };
  });

  // Shareable 24-hour live tracking token for a single tracker
  app.post<{ Params: { vehicleId: string } }>(
    '/v1/vehicles/:vehicleId/share',
    async (request, reply) => {
      const actor = getActor(request);
      if (!actor) return reply.status(401).send({ error: 'Unauthorized' });
      const vehicle = authStore
        .listVehiclesForActor(actor)
        .vehicles.find((v) => v.vehicleId === request.params.vehicleId);
      if (!vehicle) {
        return reply.status(404).send({ error: 'Tracker not found or inaccessible.' });
      }
      const share = mapOverlayStore.createShareLink(
        actor,
        vehicle.vehicleId,
        vehicle.fleetId,
        vehicle.registrationNumber
      );
      return reply.status(201).send(share);
    }
  );

  app.get<{ Params: { token: string } }>('/v1/share/:token', async (request, reply) => {
    const info = mapOverlayStore.getShareLink(request.params.token);
    if (!info) {
      return reply.status(404).send({ error: 'Tracking link expired or invalid.' });
    }
    const vehicle = authStore.vehicle(info.vehicleId);
    const live = telemetryStore
      .getLiveVehicles(info.fleetId)
      .find((v) => v.vehicleId === info.vehicleId);
    if (!vehicle) {
      return reply.status(404).send({ error: 'Tracker unavailable.' });
    }
    return {
      registrationNumber: vehicle.registrationNumber,
      vehicleLabel: vehicle.vehicleLabel,
      iconId: vehicle.iconId || 'truck',
      expiresAt: info.expiresAt,
      live: live || null,
    };
  });
}
