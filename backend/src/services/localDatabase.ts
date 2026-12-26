import { PGlite } from '@electric-sql/pglite';
import { Pool } from 'pg';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { authStore } from './authStore.js';
import { auditStore } from './auditStore.js';
import { deviceSnapshot, restoreDevices, pruneDevices } from './devices.js';
import { iconStore } from './iconStore.js';
import { mapOverlayStore } from './mapOverlayStore.js';
import { settingsStore } from './settingsStore.js';
import { telemetryStore } from './telemetryStore.js';
import { liveHub } from '../ws/liveHub.js';
import type { VehicleLiveState } from '../../../shared/types.js';

const snapshot = () => ({
  accounts: authStore.snapshot(),
  devices: deviceSnapshot(),
  tracking: telemetryStore.snapshot(),
  icons: iconStore.snapshot(),
  auditLogs: auditStore.snapshot(),
  overlays: mapOverlayStore.snapshot(),
  settings: settingsStore.snapshot(),
});
type State = ReturnType<typeof snapshot>;
function restore(state: State) {
  authStore.restore(state.accounts);
  restoreDevices(state.devices);
  telemetryStore.restore(state.tracking);
  iconStore.restore(state.icons);
  auditStore.restore(state.auditLogs);
  mapOverlayStore.restore(state.overlays);
  settingsStore.restore(state.settings);
}

// Single-process demo. Uses remote PostgreSQL when DATABASE_URL is set (Render/Neon/Supabase),
// and falls back to local PGlite disk storage in development.
export async function installDatabase(app: FastifyInstance, directory = resolve('data/pg')) {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  let queryFn: <T extends Record<string, unknown>>(sql: string, params?: unknown[]) => Promise<{ rows: T[] }>;
  let closeDb: () => Promise<void>;

  if (databaseUrl && !directory.startsWith('/tmp')) {
    const isLocalHost = databaseUrl.includes('localhost') || databaseUrl.includes('127.0.0.1');
    const pool = new Pool({
      connectionString: databaseUrl,
      ssl: isLocalHost ? undefined : { rejectUnauthorized: false },
      max: 5,
    });
    await pool.query('CREATE TABLE IF NOT EXISTS demo_state (id int PRIMARY KEY, data jsonb NOT NULL)');
    queryFn = async <T extends Record<string, unknown>>(sql: string, params?: unknown[]) => {
      const res = await pool.query<T>(sql, params);
      return { rows: res.rows };
    };
    closeDb = () => pool.end();
  } else {
    await mkdir(directory, { recursive: true });
    const db = new PGlite(directory);
    await db.exec('CREATE TABLE IF NOT EXISTS demo_state (id int PRIMARY KEY, data jsonb NOT NULL)');
    queryFn = async <T extends Record<string, unknown>>(sql: string, params?: unknown[]) => {
      const res = await db.query<T>(sql, params);
      return { rows: res.rows };
    };
    closeDb = () => db.close();
  }

  const saved = await queryFn<{ data: State }>('SELECT data FROM demo_state WHERE id = 1');
  const save = () =>
    queryFn(
      'INSERT INTO demo_state VALUES (1, $1::jsonb) ON CONFLICT (id) DO UPDATE SET data=excluded.data',
      [JSON.stringify(snapshot())]
    );
  if (saved.rows.length) restore(saved.rows[0].data);
  else await save();

  let queue = Promise.resolve();
  const locks = new WeakMap<FastifyRequest, { release: () => void; before: State }>();
  app.addHook('preHandler', async req => {
    if (req.routeOptions.url === '/v1/simulation' || ['HEAD', 'OPTIONS', 'GET'].includes(req.method)) { await queue; return; }
    const prior = queue;
    let release!: () => void;
    queue = new Promise<void>(done => { release = done; });
    await prior;
    locks.set(req, { release, before: structuredClone(snapshot()) });
  });
  app.addHook('onSend', async (req, reply, body) => {
    const lock = locks.get(req);
    if (!lock) return body;
    locks.delete(req);
    try {
      if (reply.statusCode >= 400) restore(lock.before);
      else {
        pruneDevices();
        await save();
        if (req.routeOptions.url === '/v1/telemetry/batch' && typeof body === 'string') {
          const latest: VehicleLiveState | null = JSON.parse(body).latest;
          if (latest) liveHub.broadcastVehicleUpdate(latest);
        }
      }
    } catch (error) {
      restore(lock.before);
      throw error;
    } finally {
      lock.release();
    }
    return body;
  });
  app.decorate('persistentTracking', true);
  app.addHook('onClose', closeDb);
}
