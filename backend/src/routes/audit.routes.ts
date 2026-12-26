import type { FastifyInstance } from 'fastify';
import { authStore } from '../services/authStore.js';
import { auditStore } from '../services/auditStore.js';

export async function registerAuditRoutes(app: FastifyInstance): Promise<void> {
  app.get<{ Querystring: { limit?: string } }>('/v1/audit-logs', async (request, reply) => {
    const token = request.headers.authorization?.startsWith('Bearer ')
      ? request.headers.authorization.slice(7)
      : '';
    const actor = token ? authStore.getUserFromToken(token) : null;
    if (!actor) return reply.status(401).send({ error: 'Unauthorized' });

    const limit = Number(request.query?.limit || 20);
    const logs = auditStore.list(Number.isFinite(limit) ? limit : 20);
    const scoped =
      actor.role === 'root' ? logs : logs.filter((entry) => entry.actor === actor.username);
    return reply.status(200).send({ logs: scoped });
  });
}
