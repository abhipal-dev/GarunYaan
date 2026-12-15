'use client';

import { useState } from 'react';
import {
  CalendarClock,
  KeyRound,
  ArrowUpRight,
  Building2,
  Radio,
  ShieldCheck,
  RadioTower,
} from 'lucide-react';
import type { AuthUser, LicensedVehicle, TranslationEntry } from '@shared/types';

export type ConsoleSection = 'overview' | 'users' | 'trackers' | 'languages';

interface OverviewSectionProps {
  admins: AuthUser[];
  fleets: AuthUser[];
  vehicles: LicensedVehicle[];
  translations?: TranslationEntry[];
  onNavigate: (section: ConsoleSection, action?: string) => void;
  t: (key: string, fallback: string) => string;
  owner?: AuthUser;
}

export function OverviewSection({
  admins,
  fleets,
  vehicles,
  onNavigate,
  t,
  owner,
}: OverviewSectionProps) {
  const accounts = [...admins, ...fleets];
  const active = vehicles.filter((v) => v.status === 'active');
  const paired = active.filter((v) => v.paired).length;
  const inactive = vehicles.length - active.length;
  const pending = active.length - paired;
  const limit = fleets.reduce((sum, f) => sum + f.license.maxVehicles, 0);
  const used = fleets.reduce((sum, f) => sum + f.license.usedVehicles, 0);
  const upcoming = accounts.filter(
    (u) =>
      u.status === 'active' &&
      u.expiresAt &&
      Date.parse(u.expiresAt) > Date.now() &&
      Date.parse(u.expiresAt) <= Date.now() + 14 * 86400000
  );
  if (owner) {
    const capacity = [
      { title: 'User slots', used: owner.license.usedUsers, total: owner.license.maxUsers },
      { title: 'Tracker licenses', used: owner.license.usedVehicles, total: owner.license.maxVehicles },
    ];
    return (
      <section className="admin-summary grid gap-3 sm:grid-cols-2 xl:grid-cols-3 text-xs">
        <article className="panel space-y-3">
          <h2>Account capacity</h2>
          {capacity.map((row) => (
            <div key={row.title}>
              <div className="flex justify-between mb-2">
                <span>{row.title}</span>
                <b>
                  {row.used} / {row.total}
                </b>
              </div>
              <div className="bg-elevated h-1.5 rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full"
                  style={{ width: Math.min(100, (100 * row.used) / (row.total || 1)) + '%' }}
                />
              </div>
            </div>
          ))}
          <button className="text-primary font-medium" onClick={() => onNavigate('users')}>
            {fleets.length} {fleets.length === 1 ? 'fleet account' : 'fleet accounts'} ·{' '}
            {upcoming.length} expiring soon →
          </button>
        </article>
        <article className="panel space-y-3">
          <h2>Phone pairing</h2>
          <div className="flex gap-4 items-center">
            <div
              className="size-20 rounded-full p-2 shrink-0"
              style={{
                background:
                  'conic-gradient(var(--success) ' +
                  (100 * paired) / (active.length || 1) +
                  '%, var(--elevated) 0)',
              }}
            >
              <div className="grid place-items-center bg-surface rounded-full size-full font-bold text-sm">
                {active.length ? Math.round((100 * paired) / active.length) + '%' : '—'}
              </div>
            </div>
            <dl className="grow space-y-2">
              {[
                ['Paired', paired],
                ['Awaiting pairing', pending],
                ['Inactive', inactive],
              ].map(([name, value]) => (
                <div className="flex justify-between" key={name}>
                  <dt className="text-subtle">{name}</dt>
                  <dd className="font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <button className="text-primary font-medium" onClick={() => onNavigate('trackers')}>
            Manage {vehicles.length} trackers →
          </button>
        </article>
        <article className="panel sm:col-span-2 xl:col-span-1 space-y-3">
          <h2>Fleet utilization</h2>
          <div className="flex gap-3 items-baseline">
            <strong className="text-2xl tracking-tight">
              {limit ? Math.round((100 * used) / limit) + '%' : '—'}
            </strong>
            <span className="text-subtle">{Math.max(limit - used, 0)} available licenses</span>
          </div>
          <div className="space-y-3 max-h-28 overflow-auto">
            {[...fleets]
              .sort((a, b) => b.license.usedVehicles - a.license.usedVehicles)
              .map((f) => (
                <div key={f.id} className="grid grid-cols-[1fr_1fr_auto] items-center gap-2">
                  <span className="truncate" title={f.fleetName}>
                    {f.fleetName}
                  </span>
                  <div className="h-1.5 bg-elevated rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full"
                      style={{
                        width:
                          Math.min(
                            100,
                            (100 * f.license.usedVehicles) / Math.max(f.license.maxVehicles, 1)
                          ) + '%',
                      }}
                    />
                  </div>
                  <span>
                    {f.license.usedVehicles} / {f.license.maxVehicles} ·{' '}
                    {f.license.maxVehicles
                      ? Math.round((100 * f.license.usedVehicles) / f.license.maxVehicles) + '%'
                      : '—'}
                  </span>
                </div>
              ))}
          </div>
          <p className="text-subtle">
            {used} of {limit} assigned licenses in use
          </p>
        </article>
      </section>
    );
  }
  const metrics = [
    {
      title: 'Administrators',
      scope: 'admin',
      value: admins.length,
      Icon: ShieldCheck,
      action: 'users',
      note: 'Platform partners',
    },
    {
      title: 'Fleet accounts',
      scope: 'fleet',
      value: fleets.length,
      Icon: Building2,
      action: 'users',
      note: fleets.filter((f) => f.status === 'active').length + ' enabled',
    },
    {
      title: 'Trackers',
      scope: 'all',
      value: vehicles.length,
      Icon: RadioTower,
      action: 'trackers',
      note: active.length + ' active',
    },
    {
      title: 'Paired',
      scope: 'paired',
      value: paired,
      Icon: Radio,
      action: 'trackers',
      note: pending + ' awaiting pairing',
    },
    {
      title: 'Available licenses',
      scope: 'available',
      value: Math.max(0, limit - used),
      Icon: KeyRound,
      action: 'users',
      note: 'Across fleets',
    },
    {
      title: 'Expiring soon',
      scope: 'renew',
      value: upcoming.length,
      Icon: CalendarClock,
      action: 'users',
      note: 'Within 14 days',
    },
  ] as const;
  const distribution = [
    ['Paired', paired, 'var(--chart-two)'],
    ['Needs pairing', pending, 'var(--chart-three)'],
    ['Inactive', inactive, 'var(--muted)'],
  ] as const;
  const angle = (n: number) => (vehicles.length ? (360 * n) / vehicles.length : 0) + 'deg';
  const ranked = [...fleets].sort((a, b) => b.license.usedVehicles - a.license.usedVehicles).slice(0, 5);
  return (
    <section className="space-y-4">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h1 className="font-bold">{t('OVERVIEW', 'Platform overview')}</h1>
          <p className="text-sm text-subtle mt-1">
            {accounts.length} {accounts.length === 1 ? 'account' : 'accounts'} · {upcoming.length}{' '}
            {upcoming.length === 1 ? 'renewal' : 'renewals'} due within 14 days
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="quiet" onClick={() => onNavigate('users', 'add')}>
            + Create user
          </button>
          <button
            className="primary"
            disabled={!fleets.length}
            onClick={() => onNavigate('trackers', 'add')}
          >
            Add tracker <ArrowUpRight size={16} />
          </button>
        </div>
      </div>
      <div className="portal-counts overview-counts">
        {metrics.map(({ title, value, Icon, action, scope, note }) => (
          <button
            key={title}
            onClick={() => onNavigate(action, scope)}
            className="panel text-start hover:border-primary"
          >
            <span className="flex justify-between items-center gap-2 text-sm text-subtle font-medium">
              {title}
              <Icon className="text-primary hidden sm:block" size={20} />
            </span>
            <strong className="block text-3xl my-2 tracking-tight">{value}</strong>
            <small>{note}</small>
          </button>
        ))}
      </div>
      <div className="overview-grid">
        <Growth accounts={accounts} trackers={vehicles} />
        <article className="panel">
          <h2>Tracker status</h2>
          <div className="flex items-center gap-6 py-6 flex-wrap">
            <div
              className="size-36 rounded-full p-4 mx-auto"
              aria-hidden="true"
              style={{
                background: vehicles.length
                  ? 'conic-gradient(var(--chart-two) ' +
                    angle(paired) +
                    ',var(--chart-three) 0 ' +
                    angle(active.length) +
                    ',var(--muted) 0)'
                  : 'var(--border)',
              }}
            >
              <div className="h-full bg-surface rounded-full grid place-content-center text-center">
                <strong className="text-3xl">{vehicles.length}</strong>
                <small>trackers</small>
              </div>
            </div>
            <div className="grow min-w-40 space-y-4">
              {distribution.map(([label, count, color]) => (
                <div className="flex items-center gap-2 text-sm" key={label}>
                  <span className="rounded-full size-2.5" style={{ background: color }} />
                  {label}
                  <b className="ms-auto">
                    {count} · {vehicles.length ? Math.round((count * 100) / vehicles.length) : 0}%
                  </b>
                </div>
              ))}
            </div>
          </div>
          <button className="text-primary text-sm font-semibold" onClick={() => onNavigate('trackers')}>
            Open tracker registry →
          </button>
        </article>
        <article className="panel space-y-4">
          <h2>Tracker licenses by fleet</h2>
          <p className="text-sm text-subtle">
            {used} used across {limit} allocated fleet licenses
          </p>
          {!ranked.length && (
            <p className="text-sm">Add a fleet account to start allocating licenses.</p>
          )}
          {ranked.map((f) => (
            <div key={f.id}>
              <div className="flex items-center justify-between gap-2 text-sm mb-2">
                <span className="truncate">{f.fleetName}</span>
                <span>
                  {f.license.usedVehicles} / {f.license.maxVehicles} ·{' '}
                  {f.license.maxVehicles
                    ? Math.round((f.license.usedVehicles * 100) / f.license.maxVehicles) + '%'
                    : '—'}
                </span>
              </div>
              <div className="h-2 rounded-full bg-elevated overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full"
                  style={{
                    width:
                      Math.min(
                        100,
                        (100 * f.license.usedVehicles) / Math.max(1, f.license.maxVehicles)
                      ) + '%',
                  }}
                />
              </div>
            </div>
          ))}
          <button className="text-primary text-sm font-semibold" onClick={() => onNavigate('users')}>
            Review allocations →
          </button>
        </article>

        <article className="panel">
          <h2>Needs attention</h2>
          {(
            [
              ['Renewals within 14 days', upcoming.length, 'users', 'renew'],
              [
                'Fleets at capacity',
                fleets.filter((f) => f.license.usedVehicles >= f.license.maxVehicles).length,
                'users',
                'full',
              ],
              ['Awaiting pairing', pending, 'trackers', 'pending'],
              [
                'Suspended or expired',
                accounts.filter(
                  (a) =>
                    a.status === 'suspended' || (a.expiresAt && Date.parse(a.expiresAt) <= Date.now())
                ).length,
                'users',
                'restricted',
              ],
            ] as const
          ).map(([title, n, section, action]) => (
            <button key={title} className="insight-row" onClick={() => onNavigate(section, action)}>
              {title}
              <b>{n}</b>
              <ArrowUpRight size={15} />
            </button>
          ))}
        </article>
      </div>
      <Recent accounts={accounts} upcoming={upcoming} trackers={vehicles} />
    </section>
  );
}

function Recent({
  accounts,
  upcoming,
  trackers,
}: {
  accounts: AuthUser[];
  upcoming: AuthUser[];
  trackers: LicensedVehicle[];
}) {
  const [tab, setTab] = useState('Trackers');
  const records =
    tab === 'Trackers'
      ? trackers.map((v) => ({
          name: v.registrationNumber,
          info: v.fleetName,
          date: v.createdAt,
          href: '/fleet?vehicle=' + encodeURIComponent(v.vehicleId) + '#live',
        }))
      : (tab === 'Users' ? accounts : upcoming).map((u) => ({
          name: u.fullName,
          info: u.fleetName,
          date: tab === 'Users' ? u.createdAt : u.expiresAt!,
          href: '/root?account=' + encodeURIComponent(u.id) + '#users',
        }));
  return (
    <section className="panel">
      <div className="section-intro">
        <h2>{tab === 'Renewals' ? 'Upcoming renewals' : 'Recent registrations'}</h2>
        <div className="tracker-tabs">
          {['Trackers', 'Users', 'Renewals'].map((t) => (
            <button aria-pressed={t === tab} key={t} onClick={() => setTab(t)}>
              {t}
            </button>
          ))}
        </div>
      </div>
      {!records.length ? (
        <p className="text-subtle text-sm mt-4">No records to display.</p>
      ) : (
        <div className="overflow-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th>Name</th>
                <th>Organization</th>
                <th>{tab === 'Renewals' ? 'Expires' : 'Registered'}</th>
              </tr>
            </thead>
            <tbody>
              {records
                .sort(
                  (a, b) => (tab === 'Renewals' ? 1 : -1) * (Date.parse(a.date) - Date.parse(b.date))
                )
                .slice(0, 5)
                .map((r) => (
                  <tr key={r.href}>
                    <td>
                      <a className="text-primary" href={r.href}>
                        {r.name} ↗
                      </a>
                    </td>
                    <td>{r.info}</td>
                    <td>{new Date(r.date).toLocaleDateString()}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function Growth({ accounts, trackers }: { accounts: AuthUser[]; trackers: LicensedVehicle[] }) {
  const [days, setDays] = useState(30);
  const [hover, setHover] = useState<number | null>(null);
  const today = new Date();
  const dates = Array.from(
    { length: days },
    (_, i) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - days + 1 + i)
  );
  const series = [
    { title: 'Trackers', rows: trackers, color: 'var(--primary)' },
    { title: 'Admins', rows: accounts.filter((u) => u.role === 'admin'), color: 'var(--success)' },
    { title: 'Fleets', rows: accounts.filter((u) => u.role === 'fleet'), color: 'var(--warning)' },
  ].map((s) => {
    const datesSorted = s.rows
      .map((r) => Date.parse(r.createdAt))
      .filter(Number.isFinite)
      .sort((a, b) => a - b);
    let n = 0;
    const values = dates.map((d) => {
      const end = new Date(d);
      end.setDate(d.getDate() + 1);
      while (n < datesSorted.length && datesSorted[n] < +end) n++;
      return n;
    });
    return { ...s, values };
  });
  const max = Math.max(1, ...series.map((s) => s.values[days - 1]));
  const index = hover ?? days - 1;
  const x = (i: number) => (i * 580) / (days - 1) + 10;
  const y = (v: number) => 176 - (158 * v) / max;
  const format = (i: number) =>
    dates[i].toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  return (
    <article className="panel growth">
      <div className="section-intro">
        <h2>Registration growth</h2>
        <select
          aria-label="Registration period"
          value={days}
          onChange={(e) => {
            setHover(null);
            setDays(Number(e.target.value));
          }}
        >
          {[7, 30, 90].map((d) => (
            <option key={d} value={d}>
              {d} days
            </option>
          ))}
        </select>
      </div>
      <p className="text-subtle text-xs">Cumulative registrations for records still on file</p>
      {series.some((s) => s.values[days - 1]) ? (
        <>
          <div className="chart-legend">
            <b>{format(index)}</b>
            {series.map((s) => (
              <span key={s.title}>
                <i style={{ background: s.color }} />
                {s.title} <b>{s.values[index]}</b>
              </span>
            ))}
          </div>
          <svg
            role="img"
            aria-label="Registrations by date"
            viewBox="0 0 600 190"
            preserveAspectRatio="none"
            onPointerLeave={() => setHover(null)}
            onPointerMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              setHover(
                Math.min(
                  days - 1,
                  Math.max(
                    0,
                    Math.round(((((e.clientX - r.left) / r.width) * 600 - 10) * (days - 1)) / 580)
                  )
                )
              );
            }}
          >
            {[18, 57, 97, 137, 176].map((a) => (
              <path key={a} d={'M10 ' + a + 'H590'} stroke="var(--border)" strokeDasharray="4 4" />
            ))}
            <path d={'M' + x(index) + ' 5V180'} stroke="var(--muted)" strokeDasharray="3 4" />
            {series.map((s) => (
              <g key={s.title}>
                <polyline
                  points={s.values.map((v, i) => x(i) + ',' + y(v)).join(' ')}
                  fill="none"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  stroke={s.color}
                />
                <circle
                  cx={x(index)}
                  cy={y(s.values[index])}
                  r="4"
                  stroke={s.color}
                  strokeWidth="2"
                  fill="var(--surface)"
                />
              </g>
            ))}
          </svg>
          <div className="flex justify-between text-xs text-subtle">
            {[0, Math.floor(days / 2), days - 1].map((i) => (
              <span key={i}>{format(i)}</span>
            ))}
          </div>
        </>
      ) : (
        <p className="trend-empty">No registrations recorded yet.</p>
      )}
    </article>
  );
}
