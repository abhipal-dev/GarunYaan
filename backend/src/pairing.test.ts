import { drive,routeIds } from '../../shared/simulation.js';
﻿import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createApp } from './app.js';

test('cookie login, single-use pairing, persistence, revocation and logout', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'gy-test-'));
  let app = await createApp(dir);
  t.after(async () => { await app.close(); });
  const origin = 'http://localhost:3000';
  const login = await app.inject({ method: 'POST', url: '/v1/auth/login', headers: { origin },
    payload: { identifier: 'agra_fleet', password: 'demo1234' } });
  assert.equal(login.statusCode, 200, login.body);
  assert.equal(login.json().token, undefined);
  const cookie = String(login.headers['set-cookie']);
  assert.match(cookie, /HttpOnly/);
  const headers = { origin, cookie: cookie.split(';')[0] };
  const simulation = '/v1/simulation';
  assert.equal((await app.inject({url:simulation})).statusCode,403);
  for (const route of routeIds) {
    const seconds = 15;
    const sent = await app.inject({method:'POST',url:simulation,headers,payload:{seconds,speed:45,route}});
    assert.equal(sent.statusCode,200);
    const read = await app.inject({url:simulation,headers});
    const {point}=drive(route,seconds);
    assert.equal(read.json().vehicle.heading,point.heading);
    assert.equal(read.json().vehicle.lng,point.lng);
  }
  assert.equal((await app.inject({url:'/v1/vehicles/live',headers})).json().vehicles.some((v:{vehicleId:string})=>v.vehicleId==='demo'),false);
  const vehicleId = 'veh_dl01_202';
  const simulate = (id:string) => app.inject({method:'POST',url:simulation,headers,payload:{seconds:10,speed:45,vehicleId:id}});
  assert.equal((await simulate('unrelated')).statusCode,403);
  const named = (await simulate(vehicleId)).json().vehicle;
  assert.equal(named.registrationNumber,'DL-01-GY-8891');
  assert.equal(named.vehicleId,'demo:'+vehicleId);
  assert.equal(named.isMock,true);
  const url = '/v1/vehicles/' + vehicleId + '/pairing';
  const grant = await app.inject({ method: 'POST', url, headers });
  assert.equal(grant.statusCode, 200, grant.body);
  const pair = () => app.inject({ method: 'POST', url: '/v1/devices/pair', payload: { code: grant.json().code } });
  const results = await Promise.all([pair(), pair()]);
  assert.deepEqual(results.map(r => r.statusCode).sort(), [200,400]);
  const { deviceId, token } = results.find(r => r.statusCode === 200)!.json();
  const point = { deviceId, vehicleId, clientPointId: 'fix-one', lat: 27.1, lng: 78.1,
    altitudeM: 168, heading: 95, speedKmh: 38, batteryPct: 62, powerSave: true, accuracyM: 5,
    recordedAt: new Date().toISOString() };
  const upload = () => app.inject({ method: 'POST', url: '/v1/telemetry/batch',
    headers: { authorization: 'Bearer ' + token }, payload: { vehicleId, deviceId, points: [point] } });
  const first = await upload();
  assert.deepEqual(first.json().acknowledged, ['fix-one'], first.body);
  await app.close();
  app = await createApp(dir);
  const history = await app.inject({ url: '/v1/vehicles/' + vehicleId + '/route', headers });
  assert.equal(history.json().points[0].lat, point.lat);
  const live = await app.inject({ url: '/v1/vehicles/live', headers });
  const fix = live.json().vehicles.find((v: { vehicleId: string }) => v.vehicleId === vehicleId);
  for (const field of ['altitudeM', 'heading', 'speedKmh', 'batteryPct', 'powerSave', 'accuracyM'] as const) {
    assert.equal(history.json().points[0][field], point[field]);
    assert.equal(fix[field], point[field]);
  }
  assert.equal((await upload()).json().duplicates, 1);
  assert.equal((await app.inject({ method: 'DELETE', url, headers })).statusCode, 200);
  assert.equal((await upload()).statusCode, 403);
  await app.inject({ method: 'POST', url: '/v1/auth/logout', headers });
  assert.equal((await app.inject({ url: '/v1/auth/me', headers })).statusCode, 401);
});
