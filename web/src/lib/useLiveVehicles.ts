import { useEffect, useState } from 'react';
import type { VehicleLiveState, WebSocketLiveEvent } from '@shared/types';
import { API_BASE, apiFetch, wsBaseUrl } from './session';

export function useLiveVehicles(enabled = true) {
  const [live, setLive] = useState<VehicleLiveState[]>([]);
  const [connection, setConnection] = useState('Connecting');
  useEffect(() => {
    if (!enabled) {
      setLive([]);
      setConnection('Connecting');
      return;
    }
    let disposed = false;
    let socket: WebSocket | undefined;
    let retry: ReturnType<typeof setTimeout>;
    let controller: AbortController | undefined;
    let connected = false;
    let everSucceeded = false;

    let revision = 0;
    let cursor = 'start';
    const arrivals = new Map<string, number>();

    async function refresh() {
      if (disposed || controller) return;
      const start = revision;
      controller = new AbortController();
      const timeoutMs = everSucceeded ? 8000 : 45000;
      const timer = setTimeout(() => controller?.abort(), timeoutMs);
      try {
        const res = await apiFetch(API_BASE + '/v1/vehicles/live?cursor=' + encodeURIComponent(cursor), {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error('Fleet unavailable');
        const data: {
          vehicles: VehicleLiveState[];
          cursor: string;
          reset: boolean;
          removed: string[];
        } = await res.json();
        if (disposed) return;
        everSucceeded = true;
        cursor = data.cursor;
        const after = new Map(arrivals);
        setLive((prev) => {
          if (!data.reset && !data.vehicles.length && !data.removed.length) return prev;
          const byId = new Map(prev.map((v) => [v.vehicleId, v]));
          const next = data.reset ? new Map<string, VehicleLiveState>() : new Map(byId);
          for (const id of data.removed) next.delete(id);
          for (const row of data.vehicles) {
            const existing = byId.get(row.vehicleId);
            const newer =
              existing &&
              (after.get(row.vehicleId) ?? 0) > start &&
              Date.parse(existing.lastSeenAt) >= Date.parse(row.lastSeenAt);
            next.set(row.vehicleId, newer ? existing : row);
          }
          return [...next.values()];
        });
        setConnection(connected ? 'Live' : 'Refreshing');
      } catch {
        if (!disposed) setConnection(everSucceeded ? 'Offline' : 'Connecting');
      } finally {
        clearTimeout(timer);
        controller = undefined;
      }
    }

    async function connect() {
      if (disposed) return;
      let ticket = '';
      try {
        const tRes = await apiFetch(API_BASE + '/v1/auth/ws-ticket');
        if (tRes.ok) {
          const tJson = await tRes.json();
          if (typeof tJson.ticket === 'string') ticket = tJson.ticket;
        }
      } catch {
        // Fallback to cookie auth if ticket endpoint is unreachable yet.
      }
      if (disposed) return;

      const wsUrl = wsBaseUrl().replace(/^http/, 'ws') + '/ws/live';
      const ws = new WebSocket(wsUrl);
      socket = ws;
      ws.onopen = () => ws.send(ticket ? 'ticket:' + ticket : 'subscribe');
      ws.onclose = (e) => {
        if (disposed) return;
        connected = false;
        if (e.code === 1008) {
          setLive([]);
          window.location.replace('/login');
          return;
        }
        void refresh();
        retry = setTimeout(() => void connect(), 3000);
      };
      ws.onmessage = (e) => {
        if (disposed || socket !== ws) return;
        let msg: WebSocketLiveEvent;
        try {
          msg = JSON.parse(e.data);
        } catch {
          return;
        }

        connected = true;
        everSucceeded = true;
        setConnection('Live');
        if (msg.type === 'connected') void refresh();
        if (msg.type !== 'vehicle_update' || !msg.vehicle) return;
        const update = msg.vehicle;
        arrivals.set(update.vehicleId, ++revision);
        setLive((prev) => {
          if (!prev.some((v) => v.vehicleId === update.vehicleId)) return prev;
          return prev.map((v) =>
            v.vehicleId === update.vehicleId && Date.parse(update.lastSeenAt) >= Date.parse(v.lastSeenAt)
              ? update
              : v
          );
        });
      };
    }
    void refresh();
    void connect();
    const timer = setInterval(() => {
      if (!document.hidden) void refresh();
    }, 5000);

    const resume = () => {
      if (!document.hidden) void refresh();
    };
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('online', resume);
    window.addEventListener('focus', refresh);
    return () => {
      disposed = true;
      controller?.abort();
      clearTimeout(retry);
      clearInterval(timer);

      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('online', resume);
      window.removeEventListener('focus', refresh);
      socket?.close();
    };
  }, [enabled]);
  return { live, connection };
}
