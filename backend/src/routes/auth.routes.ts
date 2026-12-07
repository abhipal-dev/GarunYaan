import type { FastifyInstance } from 'fastify';
import { loginSchema, signupSchema } from '../schemas/auth.schema.js';
import { authStore } from '../services/authStore.js';

export async function registerAuthRoutes(app: FastifyInstance): Promise<void> {
  app.post('/v1/auth/signup', async (request, reply) => {
    const parsed = signupSchema.safeParse(request.body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || 'Invalid signup fields';
      return reply.status(422).send({ error: firstIssue });
    }

    const result = authStore.signup(parsed.data);
    if (!result.ok) {
      return reply.status(409).send({ error: result.error });
    }

    return reply.status(201).send({
      token: result.token,
      user: result.user,
    });
  });

  app.post('/v1/auth/login', async (request, reply) => {
    const parsed = loginSchema.safeParse(request.body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || 'Invalid login fields';
      return reply.status(422).send({ error: firstIssue });
    }

    const result = authStore.login(parsed.data.identifier, parsed.data.password);
    if (!result.ok) {
      return reply.status(401).send({ error: result.error });
    }

    return reply.status(200).send({
      token: result.token,
      user: result.user,
    });
  });

  app.get('/v1/auth/me', async (request, reply) => {
    const authHeader = request.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    const user = authStore.getUserFromToken(token);
    if (!user) {
      return reply.status(401).send({ error: 'Unauthorized' });
    }
    return reply.status(200).send({ user });
  });
}
