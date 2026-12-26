import { createApp } from './app.js';

const PORT = Number(process.env.PORT || 4000);
const HOST =
  process.env.HOST || (process.env.RENDER || process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1');

async function bootstrap() {
  const app = await createApp(process.env.GY_DATA_DIR, true);
  await app.listen({ port: PORT, host: HOST });
  process.once('SIGINT', () => void app.close());
  process.once('SIGTERM', () => void app.close());
  app.log.info(`GarunYaan backend listening on http://${HOST}:${PORT}`);
}

bootstrap().catch((err) => {
  console.error('Failed to start GarunYaan backend:', err);
  process.exit(1);
});
