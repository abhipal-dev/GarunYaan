import Fastify from 'fastify';
import cors from '@fastify/cors';
import websocket from '@fastify/websocket';
import { registerAuthRoutes } from './routes/auth.routes.js';
import { registerAuditRoutes } from './routes/audit.routes.js';
import { registerI18nRoutes } from './routes/i18n.routes.js';
import { registerIconRoutes } from './routes/icons.routes.js';
import { registerLicensingRoutes } from './routes/licensing.routes.js';
import { registerMapOverlayRoutes } from './routes/mapOverlay.routes.js';
import { registerTelemetryRoutes } from './routes/telemetry.routes.js';

import { registerDevices } from './services/devices.js';
import { installDatabase } from './services/localDatabase.js';

export async function createApp(directory?: string, logger = false) {
  const production = process.env.NODE_ENV === 'production';
  const app = Fastify({ logger, trustProxy: production });

  const hostOrigins = (process.env.GY_PUBLIC_HOST || '')
    .split(',')
    .map((h) => h.trim().replace(/\/$/, ''))
    .filter(Boolean)
    .map((h) => (h.startsWith('https://') ? h : `https://${h}`));

  const configuredOrigins = [
    ...(process.env.GY_PUBLIC_ORIGIN || '').split(','),
    ...hostOrigins,
  ]
    .map((o) => o.trim().replace(/\/$/, ''))
    .filter(Boolean);

  if (
    production &&
    (!configuredOrigins.length ||
      configuredOrigins.some((o) => !o.startsWith('https://') || new URL(o).origin !== o))
  ) {
    throw new Error('Set GY_PUBLIC_ORIGIN (or GY_PUBLIC_HOST) to the public HTTPS origin(s)');
  }
  const origins = production ? configuredOrigins : ['http://localhost:3000', 'http://127.0.0.1:3000'];
  await app.register(cors, { origin: origins, credentials: true });
  app.addHook('onRequest', async (request, reply) => {
    const androidSocket = !production && request.url === '/ws/live' &&
      request.headers.origin === 'http://127.0.0.1:4000' && request.headers.upgrade === 'websocket';
    if (request.headers.origin && !androidSocket && !origins.includes(request.headers.origin))
      return reply.code(403).send({ error: 'Untrusted origin' });
    const cookie = request.headers.cookie?.match(/(?:^|; *)gy=([A-Za-z0-9_-]+)/);
    if (cookie && !request.headers.authorization) request.headers.authorization = 'Bearer ' + cookie[1];
    reply.header('Cache-Control', 'no-store');
  });
  await installDatabase(app, directory);
  await app.register(websocket);
  await app.register(registerDevices);
  await app.register(registerAuthRoutes);
  await app.register(registerAuditRoutes);
  await app.register(registerI18nRoutes);
  await app.register(registerIconRoutes);
  await app.register(registerLicensingRoutes);
  await app.register(registerMapOverlayRoutes);
  await app.register(registerTelemetryRoutes);

  return app;
}
