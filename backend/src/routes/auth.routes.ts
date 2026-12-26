import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  changePasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
  updateProfileSchema,
} from '../schemas/auth.schema.js';
import { auditStore } from '../services/auditStore.js';
import { authStore } from '../services/authStore.js';
import { settingsStore } from '../services/settingsStore.js';

function sessionCookieHeader(token: string, request: { protocol: string }): string {
  const https = process.env.NODE_ENV === 'production' || request.protocol === 'https';
  const sameSite = process.env.GY_CROSS_SITE === 'true' && https ? 'None' : 'Strict';
  return (
    'gy=' +
    token +
    '; HttpOnly; SameSite=' +
    sameSite +
    '; Path=/; Max-Age=86400' +
    (https ? '; Secure' : '')
  );
}

export async function registerAuthRoutes(app: FastifyInstance): Promise<void> {
  const failures = new Map<string, { count: number; until: number }>();
  app.post('/v1/auth/logout', async (request, reply) => {
    authStore.logout(request.headers.authorization?.slice(7) || '');
    const https = process.env.NODE_ENV === 'production' || request.protocol === 'https';
    const sameSite = process.env.GY_CROSS_SITE === 'true' && https ? 'None' : 'Strict';
    reply.header(
      'Set-Cookie',
      'gy=; HttpOnly; SameSite=' + sameSite + '; Path=/; Max-Age=0' + (https ? '; Secure' : '')
    );
    return { ok: true };
  });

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

    const browser = Boolean(request.headers.origin);
    if (browser) reply.header('Set-Cookie', sessionCookieHeader(result.token, request));
    return reply.status(201).send({
      token: browser ? undefined : result.token,
      user: result.user,
    });
  });

  app.post('/v1/auth/login', async (request, reply) => {
    const parsed = loginSchema.safeParse(request.body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || 'Invalid login fields';
      return reply.status(422).send({ error: firstIssue });
    }

    const tries = failures.get(request.ip);
    const limit = tries && tries.until > Date.now() ? tries : { count: 0, until: Date.now() + 60000 };
    if (limit.count >= 10) return reply.status(429).send({ error: 'Wait one minute before trying again.' });
    const result = authStore.login(parsed.data.identifier, parsed.data.password);
    if (!result.ok) {
      limit.count++;
      failures.set(request.ip, limit);
      return reply.status(401).send({ error: result.error });
    }

    const browser = Boolean(request.headers.origin);
    if (browser) reply.header('Set-Cookie', sessionCookieHeader(result.token, request));
    return reply.status(200).send({
      token: browser ? undefined : result.token,
      user: result.user,
    });
  });

  app.get('/v1/auth/demo-status', async () => {
    return {
      enabled: settingsStore.isPublicFleetDemoEnabled() && authStore.hasDemoFleet(),
    };
  });

  app.post('/v1/auth/demo', async (request, reply) => {
    if (!settingsStore.isPublicFleetDemoEnabled()) {
      return reply.status(403).send({ error: 'Public fleet demo is currently disabled.' });
    }
    const result = authStore.loginDemoFleet();
    if (!result.ok) {
      return reply.status(404).send({ error: result.error });
    }
    const browser = Boolean(request.headers.origin);
    if (browser) reply.header('Set-Cookie', sessionCookieHeader(result.token, request));
    return reply.status(200).send({
      token: browser ? undefined : result.token,
      user: result.user,
    });
  });

  app.get('/v1/admin/settings', async (request, reply) => {
    const authHeader = request.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    const actor = authStore.getUserFromToken(token);
    if (!actor) return reply.status(401).send({ error: 'Unauthorized' });
    if (actor.role !== 'root' && actor.role !== 'admin') {
      return reply.status(403).send({ error: 'Only root or admin accounts can view workspace flags.' });
    }
    return reply.status(200).send(settingsStore.snapshot());
  });

  app.patch('/v1/admin/settings', async (request, reply) => {
    const authHeader = request.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    const actor = authStore.getUserFromToken(token);
    if (!actor) return reply.status(401).send({ error: 'Unauthorized' });
    if (actor.role !== 'root' && actor.role !== 'admin') {
      return reply.status(403).send({ error: 'Only root or admin accounts can update workspace flags.' });
    }
    const parsed = z.object({ publicFleetDemoEnabled: z.boolean() }).safeParse(request.body);
    if (!parsed.success) {
      return reply.status(422).send({ error: 'Invalid settings payload.' });
    }
    const updated = settingsStore.setPublicFleetDemoEnabled(parsed.data.publicFleetDemoEnabled);
    auditStore.record({
      actor: actor.username,
      action: 'update_settings',
      target: 'public_fleet_demo',
      details: updated.publicFleetDemoEnabled ? 'Enabled Try Fleet Demo' : 'Disabled Try Fleet Demo',
    });
    return reply.status(200).send(updated);
  });

  app.post('/v1/auth/reset-password', async (request, reply) => {
    if (process.env.NODE_ENV === 'production') return reply.code(403).send({ error: 'Contact your administrator' });
    const parsed = resetPasswordSchema.safeParse(request.body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || 'Invalid reset fields';
      return reply.status(422).send({ error: firstIssue });
    }

    const res = authStore.resetPassword(parsed.data);
    if (!res.ok) {
      return reply.status(res.statusCode).send({ error: res.error });
    }
    return reply.status(200).send({ status: 'ok', message: 'Password updated successfully.' });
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

  app.get('/v1/auth/ws-ticket', async (request, reply) => {
    const authHeader = request.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    const ticket = token ? authStore.createWsTicket(token) : null;
    if (!ticket) {
      return reply.status(401).send({ error: 'Unauthorized' });
    }
    return reply.status(200).send({ ticket });
  });

  app.patch('/v1/auth/me', async (request, reply) => {
    const authHeader = request.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    const actor = authStore.getUserFromToken(token);
    if (!actor) {
      return reply.status(401).send({ error: 'Unauthorized' });
    }
    if (actor.id === 'usr_fleet_demo' && settingsStore.isPublicFleetDemoEnabled()) {
      return reply.status(403).send({ error: 'Profile details are locked on the shared public demo account.' });
    }

    const parsed = updateProfileSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(422).send({ error: parsed.error.issues[0]?.message || 'Invalid profile fields' });
    }

    const res = authStore.updateProfile(actor.id, parsed.data);
    if (!res.ok) {
      return reply.status(res.statusCode).send({ error: res.error });
    }
    return reply.status(200).send({ user: res.user });
  });

  app.post('/v1/auth/change-password', async (request, reply) => {
    const authHeader = request.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    const actor = authStore.getUserFromToken(token);
    if (!actor) {
      return reply.status(401).send({ error: 'Unauthorized' });
    }
    if (actor.id === 'usr_fleet_demo' && settingsStore.isPublicFleetDemoEnabled()) {
      return reply.status(403).send({ error: 'Password changes are disabled on the shared public demo account.' });
    }

    const parsed = changePasswordSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(422).send({ error: parsed.error.issues[0]?.message || 'Invalid password fields' });
    }

    const res = authStore.changePassword(actor.id, parsed.data.currentPassword, parsed.data.newPassword);
    if (!res.ok) {
      return reply.status(res.statusCode).send({ error: res.error });
    }
    return reply.status(200).send({ status: 'ok', message: 'Password updated successfully.' });
  });
}
