import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import Fastify from 'fastify';
import websocket from '@fastify/websocket';
import { registerAuthRoutes } from './routes/auth.routes.js';
import { registerLicensingRoutes } from './routes/licensing.routes.js';
import { registerTelemetryRoutes } from './routes/telemetry.routes.js';

test('local fleet demo accepts simulator fixes and isolates vehicle history', { timeout: 15000 }, async t => {
  const app = Fastify();
  await app.register(websocket);
  await app.register(registerAuthRoutes);
  await app.register(registerLicensingRoutes);
  await app.register(registerTelemetryRoutes);
  const base = await app.listen({ host: '127.0.0.1', port: 0 });
  t.after(() => app.close());

  const post = (url: string, payload: object, headers = {}) =>
    app.inject({ method: 'POST', url, headers, payload });
  const live = '/v1/vehicles/live';
  const route = '/v1/vehicles/veh_up80_101/route';
  assert.equal((await app.inject(live)).statusCode, 401);
  const login = await post('/v1/auth/login', { identifier: 'agra_fleet', password: 'demo1234' });
  const headers = { authorization: 'Bearer ' + login.json().token };
  const added = await post('/v1/vehicles', { registrationNumber: 'UP80DEMO', vehicleLabel: 'Test van' }, headers);
  assert.equal(added.statusCode, 201, added.body);
  const other = await post('/v1/auth/signup', {
    username: 'other_demo', fullName: 'Demo Owner', fleetName: 'Other Demo',
    country: 'IN', phone: '9000000023', password: 'demo1234',
  });
  assert.equal(other.statusCode, 201, other.body);
  const otherHeaders = { authorization: 'Bearer ' + other.json().token };
  assert.equal((await app.inject({ url: route, headers: otherHeaders })).statusCode, 403);
  assert.deepEqual((await app.inject({ url: live, headers: otherHeaders })).json().vehicles, []);

  const ws = new WebSocket(base.replace('http', 'ws') + '/ws/live');
  ws.onopen = () => ws.send(login.json().token);
  const extension = import.meta.url.endsWith('.ts') ? 'ts' : 'js';
  const script = fileURLToPath(new URL('./scripts/simulate-beacon.' + extension, import.meta.url));
  const simulator = spawn(process.execPath, [...(extension === 'ts' ? ['--import', 'tsx'] : []), script], {
    env: { ...process.env, BACKEND_URL: base }, stdio: 'inherit',
  });
  try {
    await new Promise<void>((resolve, reject) => {
      let count = 0;
      const timer = setTimeout(() => reject(Error('Missing simulator frames')), 11000);
      ws.onmessage = event => {
        if (JSON.parse(String(event.data)).type === 'vehicle_update' && ++count === 3) {
          clearTimeout(timer);
          resolve();
        }
      };
    });
    const history = async () => (await app.inject({ url: route, headers })).json().points;
    const [first] = await history();
    const send = async (point: object) => (await post('/v1/telemetry/batch', {
      deviceId: first.deviceId, vehicleId: first.vehicleId, points: [point],
    })).json();
    assert.equal((await send(first)).duplicates, 1);
    const late = await send({ ...first, clientPointId: 'older', recordedAt: new Date(Date.now() - 60000).toISOString() });
    assert.equal(late.accepted, 1);
    assert.equal(late.latest, null);
    assert.equal((await history())[0].clientPointId, 'older');
  } finally {
    ws.close();
    simulator.kill();
  }
});
