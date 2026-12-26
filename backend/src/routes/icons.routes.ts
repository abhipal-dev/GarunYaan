import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { AuthUser } from '../../../shared/types.js';
import { authStore } from '../services/authStore.js';
import { auditStore } from '../services/auditStore.js';
import { iconStore } from '../services/iconStore.js';

const createIconSchema = z.object({
  name: z.string().trim().min(2, 'Icon name must be at least 2 characters').max(40),
  category: z.enum(['tracker', 'landmark', 'geofence', 'alert']),
  color: z.string().trim().regex(/^#[a-f0-9]{6}$/i, 'Choose a valid hex color').default('#2563eb'),
  symbol: z.string().trim().max(40).optional(),
  svgPath: z.string().trim().max(2000).optional(),
  imageUrl: z
    .string()
    .max(120000)
    .regex(/^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/i, 'Upload a PNG, JPG, or WebP image')
    .optional(),
});

const updateIconSchema = z.object({
  name: z.string().trim().min(2, 'Icon name must be at least 2 characters').max(40).optional(),
  category: z.enum(['tracker', 'landmark', 'geofence', 'alert']).optional(),
  color: z.string().trim().regex(/^#[a-f0-9]{6}$/i, 'Choose a valid hex color').optional(),
  imageUrl: z
    .string()
    .max(120000)
    .regex(/^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/i, 'Upload a PNG, JPG, or WebP image')
    .optional(),
});

function getAuthenticatedActor(request: FastifyRequest): AuthUser | null {
  const authHeader = request.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  return token ? authStore.getUserFromToken(token) : null;
}

export async function registerIconRoutes(app: FastifyInstance): Promise<void> {
  app.get('/v1/icons', async (request, reply) => {
    const actor = getAuthenticatedActor(request);
    if (!actor) return reply.status(401).send({ error: 'Unauthorized' });
    return reply.status(200).send({ icons: iconStore.list() });
  });

  app.post('/v1/icons', async (request, reply) => {
    const actor = getAuthenticatedActor(request);
    if (!actor) return reply.status(401).send({ error: 'Unauthorized' });

    const parsed = createIconSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(422).send({ error: parsed.error.issues[0]?.message || 'Invalid icon fields' });
    }

    const icon = iconStore.create(actor, parsed.data);
    auditStore.record({
      actor: actor.username,
      action: 'Icon created',
      target: icon.name,
      details: `${icon.category} (${icon.id})`,
    });
    return reply.status(201).send({ icon });
  });

  app.patch<{ Params: { iconId: string } }>('/v1/icons/:iconId', async (request, reply) => {
    const actor = getAuthenticatedActor(request);
    if (!actor) return reply.status(401).send({ error: 'Unauthorized' });

    const parsed = updateIconSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(422).send({ error: parsed.error.issues[0]?.message || 'Invalid icon fields' });
    }

    const res = iconStore.update(actor, request.params.iconId, parsed.data);
    if (!res.ok) {
      return reply.status(res.statusCode).send({ error: res.error });
    }
    auditStore.record({
      actor: actor.username,
      action: 'Icon updated',
      target: res.icon.name,
      details: `${res.icon.category} (${res.icon.id})`,
    });
    return reply.status(200).send({ icon: res.icon });
  });

  app.delete<{ Params: { iconId: string } }>('/v1/icons/:iconId', async (request, reply) => {
    const actor = getAuthenticatedActor(request);
    if (!actor) return reply.status(401).send({ error: 'Unauthorized' });

    const res = iconStore.remove(actor, request.params.iconId);
    if (!res.ok) {
      return reply.status(res.statusCode).send({ error: res.error });
    }
    auditStore.record({
      actor: actor.username,
      action: 'Icon deleted',
      target: request.params.iconId,
    });
    return reply.status(200).send({ status: 'removed' });
  });
}
