import { useEffect, useState } from 'react';
import type { TelemetryPoint } from '@shared/types';
import { API_BASE, apiFetch } from './session';

type Route = { id: string; points: TelemetryPoint[]; error?: boolean };
const key = (p: TelemetryPoint) => JSON.stringify([p.deviceId, p.clientPointId]);

function todayRangeParams(): string {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  return '&from=' + encodeURIComponent(start.toISOString());
}

export function useTrackerRoute(id?: string, todayOnly = true) {
  const [route, setRoute] = useState<Route | null>(null);
  useEffect(() => {
    setRoute(null);
    if (!id) return;
    const vehicleId = id;
    const rangeQuery = todayOnly ? todayRangeParams() : '';
    const path = API_BASE + '/v1/vehicles/' + encodeURIComponent(id) + '/route?cursor=';
    let cursor = 'start';
    let controller: AbortController | undefined;
    let disposed = false;
    let points: TelemetryPoint[] = [];
    let failed = false;
    async function load() {
      if (controller || disposed || document.hidden) return;
      controller = new AbortController();
      const timeout = setTimeout(() => controller?.abort(), 10000);
      try {
        const response = await apiFetch(path + encodeURIComponent(cursor) + rangeQuery, {
          signal: controller.signal,
        });
        if (!response.ok) {
          if (response.status === 401 || response.status === 403) {
            points = [];
            cursor = 'start';
          }
          throw Error();
        }
        const data: { points: TelemetryPoint[]; cursor: string; reset: boolean; removed: string[] } =
          await response.json();
        if (disposed) return;
        if (data.reset) points = data.points;
        else if (data.points.length || data.removed.length) {
          const rows = new Map(points.map((p) => [key(p), p]));
          for (const old of data.removed) rows.delete(old);
          for (const p of data.points) rows.set(key(p), p);
          points = [...rows.values()].sort(
            (a, b) => Date.parse(a.recordedAt) - Date.parse(b.recordedAt)
          );
        } else if (!failed) return;
        cursor = data.cursor;
        failed = false;
        setRoute({ id: vehicleId, points });
      } catch {
        failed = true;
        if (!disposed) setRoute({ id: vehicleId, points, error: true });
      } finally {
        clearTimeout(timeout);
        controller = undefined;
      }
    }
    void load();
    const timer = setInterval(load, 5000);
    document.addEventListener('visibilitychange', load);
    window.addEventListener('online', load);
    return () => {
      disposed = true;
      controller?.abort();
      clearInterval(timer);
      document.removeEventListener('visibilitychange', load);
      window.removeEventListener('online', load);
    };
  }, [id, todayOnly]);
  return id && route?.id === id ? route : null;
}
