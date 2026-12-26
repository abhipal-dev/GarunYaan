import { randomBytes, randomInt, randomUUID, createHmac } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { authStore, digest } from './authStore.js';
import { auditStore } from './auditStore.js';

type Pairing = { vehicleId: string; fleetId: string; deviceId: string; key: string };
const devices = new Map<string, Pairing>();
const codes = new Map<string, { vehicleId: string; fleetId: string; expires: number }>();
const secret = randomBytes(32);
const codeKey = (code: string) => createHmac('sha256', secret).update(code).digest('hex');

export const paired = (id: string) => devices.has(id);
export const deviceSnapshot = () => [...devices];
export function restoreDevices(entries: ReturnType<typeof deviceSnapshot>) {
  devices.clear();
  entries.forEach(([key, value]) => devices.set(key, value));
}

export function pruneDevices() {
  for (const store of [devices, codes]) {
    for (const [key, record] of store) {
      const vehicle = authStore.vehicle(record.vehicleId);
      if (!vehicle || vehicle.status !== 'active' || vehicle.fleetId !== record.fleetId ||
          ('expires' in record && record.expires <= Date.now())) store.delete(key);
    }
  }
}

export function validDevice(vehicleId: string, deviceId: string, header?: string) {
  const pairing = devices.get(vehicleId);
  return pairing && pairing.deviceId === deviceId && header?.startsWith('Bearer ') &&
    pairing.key === digest(header.slice(7)) && pairing.fleetId === authStore.vehicle(vehicleId)?.fleetId &&
    authStore.vehicle(vehicleId)?.status === 'active';
}

export async function registerDevices(app: FastifyInstance) {
  app.route<{ Params: { id: string } }>({
    method: ['GET', 'POST', 'DELETE'], url: '/v1/vehicles/:id/pairing',
    async handler(req, reply) {
      const actor = authStore.getUserFromToken(req.headers.authorization?.slice(7) ?? '');
      if (!actor) return reply.code(401).send({ error: 'Sign in again' });
      const id = req.params.id;
      const vehicle = authStore.listVehiclesForActor(actor).vehicles.find(v => v.vehicleId === id);
      if (!vehicle || vehicle.status !== 'active' || !['root','admin','fleet'].includes(actor.role))
        return reply.code(403).send({ error: 'Select an active vehicle' });
      if (req.method === 'GET') return {
        paired: paired(id), pending: [...codes.values()].some(r => r.vehicleId === id && r.expires > Date.now()),
      };
      pruneDevices();
      for (const [key, record] of codes) if (record.vehicleId === id) codes.delete(key);
      if (req.method === 'DELETE') {
        devices.delete(id);
        auditStore.record({
          actor: actor.username,
          action: 'Tracker unpaired',
          target: vehicle.registrationNumber,
          details: vehicle.vehicleId,
        });
        return { paired: false };
      }
      let code: string;
      do { code = String(randomInt(100000, 1000000)); } while (codes.has(codeKey(code)));
      const expires = Date.now() + 300000;
      codes.set(codeKey(code), { vehicleId: id, fleetId: vehicle.fleetId, expires });
      return { code, expires };
    },
  });

  let attempts = 0;
  let reset = 0;
  app.post<{ Body: { code?: string } }>('/v1/devices/pair', async (req, reply) => {
    if (Date.now() >= reset) { attempts = 0; reset = Date.now() + 60000; }
    if (++attempts > 10) return reply.code(429).send({ error: 'Try again in one minute' });
    pruneDevices();
    const key = codeKey(String(req.body?.code ?? ''));
    const pending = codes.get(key);
    if (!pending) return reply.code(400).send({ error: 'Invalid or expired code' });
    codes.delete(key);
    const { vehicleId, fleetId } = pending;
    const vehicle = authStore.vehicle(vehicleId)!;
    const token = randomBytes(32).toString('base64url');
    const deviceId = randomUUID();
    devices.set(vehicleId, { vehicleId, fleetId, deviceId, key: digest(token) });
    auditStore.record({
      actor: vehicle.fleetName || fleetId,
      action: 'Tracker paired',
      target: vehicle.registrationNumber,
      details: `Device ${deviceId.slice(0, 8)}`,
    });
    return { vehicleId, deviceId, token, registrationNumber: vehicle.registrationNumber };
  });
}
