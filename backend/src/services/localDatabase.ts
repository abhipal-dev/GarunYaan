import { PGlite } from '@electric-sql/pglite';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { authStore } from './authStore.js';
import { deviceSnapshot, restoreDevices, pruneDevices } from './devices.js';
import { telemetryStore } from './telemetryStore.js';
import { liveHub } from '../ws/liveHub.js';
import type { VehicleLiveState } from '../../../shared/types.js';

const snapshot = () => ({
  accounts: authStore.snapshot(), devices: deviceSnapshot(), tracking: telemetryStore.snapshot(),
});
type State = ReturnType<typeof snapshot>;
function restore(state: State) {
  authStore.restore(state.accounts);
  restoreDevices(state.devices);
  telemetryStore.restore(state.tracking);
}

// Single-process demo. Serialize mutations and commit before sending acknowledgements.
export async function installDatabase(app: FastifyInstance, directory = resolve('data/pg')) {
  await mkdir(directory, { recursive: true });
  const db = new PGlite(directory);
  await db.exec('CREATE TABLE IF NOT EXISTS demo_state (id int PRIMARY KEY, data jsonb NOT NULL)');
  const saved = await db.query<{ data: State }>('SELECT data FROM demo_state WHERE id = 1');
  const save = () => db.query('INSERT INTO demo_state VALUES (1, $1::jsonb) ON CONFLICT (id) DO UPDATE SET data=excluded.data', [JSON.stringify(snapshot())]);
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
  app.addHook('onClose', async () => { await db.close(); });
}
