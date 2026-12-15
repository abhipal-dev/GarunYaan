import Fastify from 'fastify';
import cors from '@fastify/cors';
import websocket from '@fastify/websocket';
import { registerAuthRoutes } from './routes/auth.routes.js';
import { registerI18nRoutes } from './routes/i18n.routes.js';
import { registerLicensingRoutes } from './routes/licensing.routes.js';
import { registerTelemetryRoutes } from './routes/telemetry.routes.js';

import { registerDevices } from './services/devices.js';
import { installDatabase } from './services/localDatabase.js';

export async function createApp(directory?: string, logger = false) {
  const app = Fastify({ logger });

  const origins = ['http://localhost:3000', 'http://127.0.0.1:3000'];
  await app.register(cors, { origin: origins, credentials: true });
  app.addHook('onRequest', async (request, reply) => {
    const androidSocket = request.url === '/ws/live' &&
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
  await app.register(registerI18nRoutes);
  await app.register(registerLicensingRoutes);
  await app.register(registerTelemetryRoutes);

  return app;
}
