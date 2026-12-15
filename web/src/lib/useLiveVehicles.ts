import { useEffect, useState } from 'react';
import type { VehicleLiveState, WebSocketLiveEvent } from '@shared/types';
import { API_BASE, apiFetch } from './session';

export function useLiveVehicles(enabled=true) {
  const [live, setLive] = useState<VehicleLiveState[]>([]);
  const [connection, setConnection] = useState('Connecting');
  useEffect(() => {
    if(!enabled){setLive([]);setConnection('Connecting');return;}
    let disposed = false;
    let socket: WebSocket;
    let retry: ReturnType<typeof setTimeout>;
    let controller: AbortController | undefined;
    let connected = false;
    let lastFrame = 0;
    let revision = 0;
    const arrivals = new Map<string, number>();

    async function refresh() {
      if (disposed || controller) return;
      const start = revision;
      controller = new AbortController();
      const timer = setTimeout(() => controller?.abort(), 6000);
      try {
        const res = await apiFetch(API_BASE + '/v1/vehicles/live', { signal: controller.signal });
        if (!res.ok) throw new Error('Fleet unavailable');
        const rows: VehicleLiveState[] = (await res.json()).vehicles;
        if (disposed) return;
        const after = new Map(arrivals);
        setLive(prev => {
          const byId = new Map(prev.map(v => [v.vehicleId, v]));
          const next = rows.map(v => {
            const existing = byId.get(v.vehicleId);
            return existing && Date.parse(existing.lastSeenAt) > Date.parse(v.lastSeenAt) ? existing : v;
          });
          for (const v of prev) {
            if ((after.get(v.vehicleId) ?? 0) > start && !rows.some(r => r.vehicleId === v.vehicleId)) next.push(v);
          }
          return next;
        });
        setConnection(connected ? 'Live' : 'Refreshing');
      } catch {
        if (!disposed) setConnection('Offline');
      } finally {
        clearTimeout(timer);
        controller = undefined;
      }
    }

    function connect() {
      const ws = new WebSocket(API_BASE.replace(/^http/, 'ws') + '/ws/live');
      socket = ws;
      ws.onopen = () => ws.send('subscribe');
      ws.onclose = e => {
        if (disposed) return;
        connected = false;
        if (e.code === 1008) {
          setLive([]);
          window.location.replace('/login');
          return;
        }
        void refresh();
        retry = setTimeout(connect, 3000);
      };
      ws.onmessage = e => {
        if (disposed || socket !== ws) return;
        let msg: WebSocketLiveEvent;
        try { msg = JSON.parse(e.data); } catch { return; }
        lastFrame = Date.now();
        connected = true;
        setConnection('Live');
        if (msg.type === 'connected') void refresh();
        if (msg.type !== 'vehicle_update' || !msg.vehicle) return;
        const update = msg.vehicle;
        arrivals.set(update.vehicleId, ++revision);
        setLive(prev => {
          if (!prev.some(v => v.vehicleId === update.vehicleId)) return [...prev, update];
          return prev.map(v => v.vehicleId === update.vehicleId &&
            Date.parse(update.lastSeenAt) >= Date.parse(v.lastSeenAt) ? update : v);
        });
      };
    }
    void refresh();
    connect();
    const timer = setInterval(() => {
      if (!connected || Date.now() - lastFrame > 12000) void refresh();
    }, 5000);
    const reconcile = setInterval(refresh, 30000);
    window.addEventListener('focus', refresh);
    return () => {
      disposed = true;
      controller?.abort();
      clearTimeout(retry);
      clearInterval(timer);
      clearInterval(reconcile);
      window.removeEventListener('focus', refresh);
      socket.close();
    };
  }, [enabled]);
  return { live, connection };
}
