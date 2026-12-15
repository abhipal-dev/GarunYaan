'use client';

import { memo, useId, useMemo, useState } from 'react';
import type { TelemetryPoint, VehicleLiveState } from '@shared/types';
import { usePreferences } from './Preferences';
import { routeKilometers } from '@/lib/routeDistance';

const metrics = ['Speed', 'Battery', 'Accuracy'] as const;
type Metric = (typeof metrics)[number];

const TrendPlot = memo(function TrendPlot({
  samples,
  metric,
  limit,
}: {
  samples: { time: number; value: number }[];
  metric: Metric;
  limit: number;
}) {
  const gradient = useId();
  const first = samples[0].time,
    last = samples[samples.length - 1].time;
  const x = (time: number) => (600 * (time - first)) / (last - first);
  const y = (value: number) => 112 - (108 * value) / limit;
  const segments: { x: number; y: number }[][] = [];
  samples.forEach((sample, i) => {
    // Leave breaks in the trace when the phone has not reported for five minutes.
    if (!i || sample.time - samples[i - 1].time > 300000) segments.push([]);
    segments[segments.length - 1].push({ x: x(sample.time), y: y(sample.value) });
  });
  return (
    <svg
      viewBox="0 0 600 116"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="trend-plot w-full"
    >
      <defs>
        <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".21" />
          <stop offset="1" stopColor="currentColor" stopOpacity=".015" />
        </linearGradient>
      </defs>
      {[4, 31, 58, 85, 112].map((h) => (
        <line key={h} x1="0" x2="600" y1={h} y2={h} stroke="var(--border)" strokeDasharray="4 4" />
      ))}
      {segments.map((segment, i) => {
        const start = segment[0];
        if (segment.length === 1)
          return <circle key={i} cx={start.x} cy={start.y} r="2.5" fill="currentColor" />;
        const end = segment[segment.length - 1];
        const path = segment
          .map((p, i) =>
            i === 0
              ? 'M' + p.x + ' ' + p.y
              : metric === 'Battery'
              ? 'H' + p.x + 'V' + p.y
              : 'L' + p.x + ' ' + p.y
          )
          .join(' ');
        if (metric === 'Accuracy') {
          return (
            <path
              key={i}
              d={segment.map((p) => 'M' + p.x + ' 112V' + p.y).join(' ')}
              stroke="currentColor"
              opacity=".8"
              strokeWidth={Math.min(6, 480 / samples.length)}
              strokeLinecap="round"
            />
          );
        }
        return (
          <g key={i}>
            {metric === 'Speed' && (
              <path
                fill={'url(#' + gradient + ')'}
                d={path + ' L' + end.x + ' 112 L' + start.x + ' 112 Z'}
              />
            )}
            <path
              d={path}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </g>
        );
      })}
    </svg>
  );
});

function EmptyPlot({ selected = true }: { selected?: boolean }) {
  return (
    <div className="empty-plot">
      <span>{selected ? 'No data available' : 'Select a tracker'}</span>
    </div>
  );
}
export const Trend = memo(function Trend({
  points,
  metric,
  unit,
  hasTracker = true,
}: {
  points: TelemetryPoint[];
  metric: Metric;
  unit: string;
  hasTracker?: boolean;
}) {
  const { prefs } = usePreferences();

  const [cursor, setCursor] = useState<number | null>(null);
  const samples = useMemo(
    () =>
      points.flatMap((point) => {
        const value =
          metric === 'Battery'
            ? point.batteryPct
            : metric === 'Accuracy'
            ? point.accuracyM
            : point.hasSpeed === false
            ? NaN
            : point.speedKmh / (unit === 'mph' ? 1.609344 : 1);
        const time = Date.parse(point.recordedAt);
        return Number.isFinite(value) && Number.isFinite(time) ? [{ value, time }] : [];
      }),
    [points, metric, unit]
  );
  if (samples.length < 2) return <EmptyPlot selected={hasTracker} />;
  const first = samples[0].time;
  const last = samples[samples.length - 1].time;
  if (first === last) return <EmptyPlot />;
  const formatTime = (t: number) =>
    new Date(t).toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
      second: last - first < 60000 ? '2-digit' : undefined,
      hour12: prefs.clock === 'auto' ? undefined : prefs.clock === '12',
    });
  const date = (t: number) => new Date(t).toLocaleDateString(prefs.date);
  const max = Math.max(...samples.map((p) => p.value));
  const min = Math.min(...samples.map((p) => p.value));
  const constant = min === max;
  const limit = metric === 'Battery' ? 100 : Math.max(4, Math.ceil(max / 4) * 4);
  const x = (time: number) => (600 * (time - first)) / (last - first);
  const y = (value: number) => 112 - (108 * value) / limit;
  const selected = cursor === null ? samples.length - 1 : Math.min(cursor, samples.length - 1);
  const current = samples[selected];
  const color = 'var(--plot-' + metric.toLowerCase() + ')';
  const label = Math.round(current.value * 10) / 10 + ' ' + unit;
  return (
    <div dir="ltr" className="trend" style={{ color }}>
      <div className="flex flex-wrap justify-between items-baseline gap-x-2 text-xs">
        <span>
          <b className="text-xl">{label}</b>{' '}
          <span className="text-subtle">
            · {date(current.time)} {formatTime(current.time)}
          </span>
        </span>
        <span className="text-subtle">
          {constant
            ? 'Steady · ' + samples.length + ' fixes'
            : metric === 'Accuracy'
            ? 'Lower is better'
            : metric === 'Battery'
            ? 'Range ' + min + '–' + max + '%'
            : 'Peak ' + Math.round(max * 10) / 10 + ' ' + unit}
        </span>
      </div>
      <div className="flex gap-2 mt-2">
        <div className="flex flex-col justify-between text-end text-subtle text-[11px]">
          {[limit, limit * 0.75, limit / 2, limit * 0.25, 0].map((n) => (
            <span key={n}>{n}</span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          <TrendPlot samples={samples} metric={metric} limit={limit} />
          <div
            className="absolute top-0 bottom-0 border-s border-dashed border-current"
            style={{ left: x(current.time) / 6 + '%' }}
          >
            <span
              className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-current"
              style={{ top: (y(current.value) / 116) * 100 + '%' }}
            />
          </div>
          <div
            className="trend-target"
            role="slider"
            tabIndex={0}
            aria-label={metric + ' history'}
            aria-valuemin={1}
            aria-valuemax={samples.length}
            aria-valuenow={selected + 1}
            aria-valuetext={label + ' at ' + date(current.time) + ' ' + formatTime(current.time)}
            onKeyDown={(e) => {
              if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
              e.preventDefault();
              setCursor(
                e.key === 'Home'
                  ? 0
                  : e.key === 'End'
                  ? null
                  : Math.max(
                      0,
                      Math.min(samples.length - 1, selected + (e.key === 'ArrowRight' ? 1 : -1))
                    )
              );
            }}
            onPointerMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const t = first + ((last - first) * (e.clientX - rect.left)) / rect.width;
              let low = 0,
                high = samples.length - 1;
              while (low < high) {
                const mid = (low + high) >> 1;
                if (samples[mid].time < t) low = mid + 1;
                else high = mid;
              }
              setCursor(low && t - samples[low - 1].time < samples[low].time - t ? low - 1 : low);
            }}
            onPointerLeave={() => setCursor(null)}
            onBlur={() => setCursor(null)}
          />
        </div>
      </div>
      <div className="flex justify-between ms-6 text-[11px] text-subtle">
        {[first, (first + last) / 2, last].map((t) => (
          <span key={t}>{last - first > 86400000 ? date(t) : formatTime(t)}</span>
        ))}
      </div>
    </div>
  );
});

export function TrackerAnalytics({
  vehicle,
  points,
  message,
  speedUnit,
  speed,
  battery,
}: {
  vehicle?: VehicleLiveState;
  points: TelemetryPoint[];
  message: string;
  speedUnit: string;
  speed: string;
  battery: string;
}) {
  const [range, setRange] = useState('Recorded');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const day = (delta: number) =>
    new Date(today.getFullYear(), today.getMonth(), today.getDate() + delta).getTime();
  const start =
    range === 'Custom'
      ? from
        ? Date.parse(from + 'T00:00:00')
        : -Infinity
      : range === 'Today'
      ? day(0)
      : range === 'Yesterday'
      ? day(-1)
      : range === '7 days'
      ? day(-6)
      : range === '30 days'
      ? day(-29)
      : -Infinity;
  const end =
    range === 'Custom'
      ? to
        ? Date.parse(to + 'T23:59:59.999')
        : Infinity
      : range === 'Yesterday'
      ? day(0) - 1
      : Infinity;
  const data = useMemo(
    () => points.filter((p) => Date.parse(p.recordedAt) >= start && Date.parse(p.recordedAt) <= end),
    [points, start, end]
  );
  const miles = speedUnit === 'mph';
  const distance = (n: number) => (n / (miles ? 1.609344 : 1)).toFixed(2) + (miles ? ' mi' : ' km');
  const speedUnitLabel = miles ? ' mph' : ' km/h';
  const { speeds, bins, changes, motion, totalKm } = useMemo(() => {
    const speeds = data
      .filter((p) => p.hasSpeed !== false && Number.isFinite(p.speedKmh))
      .map((p) => p.speedKmh / (miles ? 1.609344 : 1));
    const hourly =
      data.length > 0 &&
      Date.parse(data[data.length - 1].recordedAt) - Date.parse(data[0].recordedAt) < 86400000;
    const bins = new Map<string, number>();
    const motion = new Map<string, number>();
    const changes: TelemetryPoint[] = [];
    data.forEach((p, i) => {
      const when = new Date(p.recordedAt);
      const label = when.toLocaleDateString() + (hourly ? ' ' + when.getHours() + ':00' : '');
      bins.set(label, (bins.get(label) || 0) + (i ? routeKilometers([data[i - 1], p]) : 0));
      const state = p.motionState || 'unknown';
      motion.set(state, (motion.get(state) || 0) + 1);
      if (!i || data[i - 1].motionState !== p.motionState) changes.push(p);
    });
    return {
      speeds,
      bins,
      motion,
      changes,
      totalKm: Array.from(bins.values()).reduce((sum, d) => sum + d, 0),
    };
  }, [data, miles]);
  const max = Math.max(0.001, ...bins.values());
  const motionColor = (state: string) =>
    state === 'stationary'
      ? 'var(--stopped)'
      : state === 'walking'
      ? 'var(--moving)'
      : state === 'in_vehicle'
      ? 'var(--plot-speed)'
      : '#969ba5';
  const motionLabel = (state: string) =>
    state === 'stationary'
      ? 'Stopped'
      : state === 'in_vehicle'
      ? 'In vehicle'
      : state === 'walking'
      ? 'Walking'
      : 'Unknown';
  let angle = 0;
  const segments = Array.from(motion, ([state, n]) => {
    const a = angle;
    angle += (360 * n) / data.length;
    return motionColor(state) + ' ' + a + 'deg ' + angle + 'deg';
  });
  return (
    <>
      {vehicle && !message && (
        <div className="tracker-tools range">
          {['Recorded', 'Today', 'Yesterday', '7 days', '30 days', 'Custom'].map((r) => (
            <button key={r} aria-pressed={range === r} onClick={() => setRange(r)}>
              {r}
            </button>
          ))}
          {range === 'Custom' && (
            <>
              <input
                type="date"
                aria-label="From"
                max={to}
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
              <input
                type="date"
                aria-label="Through"
                min={from}
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </>
          )}
        </div>
      )}
      <div className="tracker-metrics">
        {[
          ['Current speed', speed],
          ['Recorded distance', data.length > 1 ? distance(totalKm) : '—'],
          ['Last battery', battery],
          [
            'GPS accuracy',
            vehicle?.onDuty && vehicle.accuracyM != null ? vehicle.accuracyM + ' m' : '—',
          ],
        ].map(([label, value]) => (
          <article key={label}>
            <small>{label}</small>
            <strong>{value}</strong>
          </article>
        ))}
      </div>
      {vehicle && message && (
        <p role="status" className="text-sm text-subtle">
          {message}
        </p>
      )}
      {data.length > 0 && (
        <p className="text-xs text-subtle">
          {data.length} recorded fixes · {new Date(data[0].recordedAt).toLocaleString()} –{' '}
          {new Date(data.at(-1)!.recordedAt).toLocaleString()} · Distance estimated between consecutive
          fixes.
        </p>
      )}
      <div className="tracker-charts">
        <article>
          <h3 style={{ '--series': 'var(--plot-speed)' } as React.CSSProperties}>Speed history</h3>
          {speeds.length > 0 && (
            <p className="text-xs text-subtle mb-3">
              Sample average {(speeds.reduce((sum, n) => sum + n, 0) / speeds.length).toFixed(1)}
              {speedUnitLabel} · Maximum {Math.max(...speeds).toFixed(1)}
              {speedUnitLabel}
            </p>
          )}
          <Trend
            hasTracker={!!vehicle}
            points={data}
            metric="Speed"
            unit={speedUnit === 'mph' ? 'mph' : 'km/h'}
          />
        </article>
        <article className="distance-card">
          <h3 style={{ '--series': 'var(--plot-distance)' } as React.CSSProperties}>
            Distance travelled
          </h3>
          {data.length < 2 ? (
            <EmptyPlot selected={!!vehicle} />
          ) : (
            <>
              <p className="text-sm mb-3 font-medium" style={{ color: 'var(--plot-distance)' }}>
                {distance(totalKm)} total · {bins.size} {bins.size === 1 ? 'interval' : 'intervals'}
              </p>
              <div className="distance-bars">
                {Array.from(bins, ([label, n]) => (
                  <div
                    key={label}
                    tabIndex={0}
                    title={label + ' · ' + distance(n)}
                    aria-label={label + ' · ' + distance(n)}
                  >
                    <span style={{ height: Math.max(0.6, (100 * n) / max) + '%' }} />
                    {bins.size <= 6 && <small>{(n / (miles ? 1.609344 : 1)).toFixed(1)}</small>}
                  </div>
                ))}
              </div>
              <div className="flex justify-between mt-2 text-subtle">
                <span>{Array.from(bins.keys())[0]}</span>
                {bins.size > 1 && <span>{Array.from(bins.keys()).at(-1)}</span>}
              </div>
            </>
          )}
        </article>

        <article>
          <h3 style={{ '--series': 'var(--plot-battery)' } as React.CSSProperties}>Battery history</h3>
          <Trend hasTracker={!!vehicle} points={data} metric="Battery" unit="%" />
        </article>

        <article>
          <h3 style={{ '--series': 'var(--plot-accuracy)' } as React.CSSProperties}>GPS accuracy</h3>
          <Trend hasTracker={!!vehicle} points={data} metric="Accuracy" unit="m" />
        </article>
        <article>
          <h3 style={{ '--series': 'var(--plot-motion)' } as React.CSSProperties}>
            Motion by GPS sample
          </h3>
          {!motion.size ? (
            <EmptyPlot selected={!!vehicle} />
          ) : (
            <div className="motion-summary">
              <div className="motion-total">
                <div
                  className="motion-ring"
                  aria-hidden
                  style={{ background: 'conic-gradient(' + segments.join(',') + ')' }}
                />
                <strong>{data.length.toLocaleString()}</strong>
                <small>GPS samples</small>
              </div>
              <div className="motion-legend">
                {Array.from(motion, ([state, count]) => (
                  <div key={state}>
                    <span>
                      <i style={{ background: motionColor(state) }} />
                      {motionLabel(state)}
                    </span>
                    <strong>{((100 * count) / data.length).toFixed(1)}%</strong>
                    <small>
                      {count.toLocaleString()} {count === 1 ? 'sample' : 'samples'}
                    </small>
                  </div>
                ))}
              </div>
            </div>
          )}
        </article>
        <article>
          <h3 style={{ '--series': 'var(--plot-activity)' } as React.CSSProperties}>Recent activity</h3>
          {!changes.length ? (
            <EmptyPlot selected={!!vehicle} />
          ) : (
            changes
              .slice(-6)
              .reverse()
              .map((p) => (
                <p className="flex justify-between py-2 border-b border-line" key={p.clientPointId}>
                  <span>
                    <span style={{ color: motionColor(p.motionState) }}>● </span>
                    {motionLabel(p.motionState)}
                  </span>
                  <time>{new Date(p.recordedAt).toLocaleString()}</time>
                </p>
              ))
          )}
        </article>
      </div>
    </>
  );
}
