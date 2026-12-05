import type { FastifyInstance } from 'fastify';
import { telemetryBatchSchema } from '../schemas/telemetry.schema.js';
import { telemetryStore } from '../services/telemetryStore.js';
import { liveHub } from '../ws/liveHub.js';

/**
 * Telemetry ingestion, route history, and live WebSocket routes.
 */
export async function registerTelemetryRoutes(app: FastifyInstance): Promise<void> {
  app.get('/v1/health', async () => {
    return { status: 'ok', service: 'garunyaan-backend', timestamp: new Date().toISOString() };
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

    const { vehicleId, points } = parsed.data;
    const result = telemetryStore.ingestBatch(vehicleId, points);

    if (result.latest) {
      liveHub.broadcastVehicleUpdate(result.latest);
    }

    return reply.status(200).send({
      status: 'ok',
      accepted: result.accepted,
      rejected: result.rejected,
      duplicates: result.duplicates,
      latest: result.latest,
    });
  });

  // Fetch all live vehicle positions for a fleet
  app.get<{ Querystring: { fleetId?: string } }>('/v1/vehicles/live', async (request) => {
    const vehicles = telemetryStore.getLiveVehicles(request.query.fleetId);
    return { vehicles };
  });

  // Fetch route breadcrumbs for a single vehicle
  app.get<{ Params: { vehicleId: string } }>('/v1/vehicles/:vehicleId/route', async (request) => {
    const points = telemetryStore.getVehicleRoute(request.params.vehicleId);
    return {
      vehicleId: request.params.vehicleId,
      pointCount: points.length,
      points,
    };
  });

  // Real-time WebSocket stream (dashboard & mobile live map subscribe here)
  app.get<{ Querystring: { fleetId?: string } }>(
    '/ws/live',
    { websocket: true },
    (socket, request) => {
      const fleetId = request.query.fleetId || 'all';
      const unsubscribe = liveHub.subscribe(fleetId, socket);
      socket.on('close', () => unsubscribe());
    }
  );
}
