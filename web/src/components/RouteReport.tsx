'use client';

import { useEffect, useState } from 'react';
import type { LicensedVehicle, TelemetryPoint } from '@shared/types';
import { API_BASE, apiFetch } from '@/lib/session';
import { usePreferences } from './Preferences';

import { Trend } from './TrackerAnalytics';
import { routeKilometers } from '@/lib/routeDistance';

export function RouteReport({ vehicles, report }: { vehicles: LicensedVehicle[]; report: boolean }) {
  const [id, setId] = useState(vehicles[0]?.vehicleId || '');
  const [points, setPoints] = useState<TelemetryPoint[]>([]);
  const [notice, setNotice] = useState('');
  const { prefs } = usePreferences();
  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    setPoints([]);
    setNotice('Loading recorded positions…');
    apiFetch(API_BASE + '/v1/vehicles/' + encodeURIComponent(id) + '/route', {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw Error();
        const { points } = (await response.json()) as { points: TelemetryPoint[] };
        if (controller.signal.aborted) return;
        setPoints(points);
        setNotice(points.length ? '' : 'No recorded positions for this tracker.');
      })
      .catch(() => {
        if (!controller.signal.aborted) setNotice('Unable to load route history.');
      });
    return () => controller.abort();
  }, [id]);
  if (!vehicles.length) return <p>No trackers registered in this workspace.</p>;
  const km = routeKilometers(points);
  const miles = prefs.unit === 'mph';
  const format = (iso: string) =>
    new Date(iso).toLocaleString(prefs.date, {
      hour12: prefs.clock === 'auto' ? undefined : prefs.clock === '12',
    });
  return (
    <section data-report={report} className="space-y-4 text-sm font-normal">
      <select
        aria-label="Tracker"
        className="table-tool w-full"
        value={id}
        onChange={(e) => setId(e.target.value)}
      >
        {vehicles.map((v) => (
          <option key={v.vehicleId} value={v.vehicleId}>
            {v.registrationNumber} · {v.vehicleLabel}
          </option>
        ))}
      </select>
      {notice && <p role="status">{notice}</p>}
      {!!points.length &&
        (report ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="panel">
                Recorded fixes<strong className="block text-2xl">{points.length}</strong>
              </div>
              <div className="panel">
                Approx. distance
                <strong className="block text-2xl">
                  {points.length < 2
                    ? '—'
                    : (km * (miles ? 0.621371 : 1)).toFixed(2) + (miles ? ' mi' : ' km')}
                </strong>
              </div>
            </div>
            <div className="report-grid">
              {(['Speed', 'Accuracy', 'Battery'] as const).map((metric) => (
                <article className="panel" key={metric}>
                  <h3>{metric === 'Accuracy' ? 'GPS accuracy' : metric}</h3>
                  <Trend
                    metric={metric}
                    points={points}
                    unit={
                      metric === 'Speed' ? (miles ? 'mph' : 'km/h') : metric === 'Battery' ? '%' : 'm'
                    }
                  />
                </article>
              ))}
            </div>
            <h3>Latest positions</h3>
            <div className="overflow-auto">
              <table className="w-full text-start text-xs">
                <thead>
                  <tr>
                    {['Recorded', 'Latitude', 'Longitude', 'Speed', 'Battery'].map((t) => (
                      <th className="text-start py-2" key={t}>
                        {t}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {points
                    .slice(-5)
                    .reverse()
                    .map((p, i) => (
                      <tr className="border-t border-line" key={i}>
                        <td className="py-2">{format(p.recordedAt)}</td>
                        <td>{p.lat.toFixed(5)}</td>
                        <td>{p.lng.toFixed(5)}</td>
                        <td>
                          {p.hasSpeed === false
                            ? '—'
                            : (p.speedKmh * (miles ? 0.621371 : 1)).toFixed(1) +
                              (miles ? ' mph' : ' km/h')}
                        </td>
                        <td>{p.batteryPct}%</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
            <p>
              {format(points[0].recordedAt)} – {format(points[points.length - 1].recordedAt)}
            </p>
            <p className="subtle">
              Distance connects consecutive stored GPS fixes. Gaps, GPS drift and separate trips can
              affect this estimate.
            </p>
          </>
        ) : (
          <div className="max-h-72 overflow-auto">
            {points
              .slice()
              .reverse()
              .map((pt, i) => (
                <div key={i} className="border-b border-line py-3 flex flex-wrap justify-between gap-2">
                  <span>{format(pt.recordedAt)}</span>
                  <span dir="ltr" className="font-mono">
                    {pt.lat.toFixed(5)}, {pt.lng.toFixed(5)}
                  </span>
                </div>
              ))}
          </div>
        ))}
      <a className="primary" href={'/fleet?vehicle=' + encodeURIComponent(id) + '#live'}>
        View tracker on Home
      </a>
    </section>
  );
}
