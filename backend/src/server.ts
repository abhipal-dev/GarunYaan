import Fastify from 'fastify';
import cors from '@fastify/cors';
import websocket from '@fastify/websocket';
import { registerAuthRoutes } from './routes/auth.routes.js';
import { registerI18nRoutes } from './routes/i18n.routes.js';
import { registerLicensingRoutes } from './routes/licensing.routes.js';
import { registerTelemetryRoutes } from './routes/telemetry.routes.js';

const PORT = Number(process.env.PORT || 4000);
const HOST = process.env.HOST || '0.0.0.0';

async function bootstrap() {
  const app = Fastify({ logger: true });

  await app.register(cors, { origin: true });
  await app.register(websocket);
  await app.register(registerAuthRoutes);
  await app.register(registerI18nRoutes);
  await app.register(registerLicensingRoutes);
  await app.register(registerTelemetryRoutes);

  await app.listen({ port: PORT, host: HOST });
  app.log.info(`GarunYaan backend listening on http://${HOST}:${PORT}`);
}

bootstrap().catch((err) => {
  console.error('Failed to start GarunYaan backend:', err);
  process.exit(1);
});
