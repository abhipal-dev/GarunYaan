'use client';

import React, { useState } from 'react';
import type { AuthUser, LicensedVehicle, TranslationEntry } from '@shared/types';

export type ConsoleSection = 'overview' | 'users' | 'trackers' | 'languages';

interface OverviewSectionProps {
  admins: AuthUser[];
  fleets: AuthUser[];
  vehicles: LicensedVehicle[];
  translations: TranslationEntry[];
  onNavigate: (section: ConsoleSection) => void;
  t: (key: string, fallback: string) => string;
}

const CHART_7D = [
  { day: '01 Dec', vehicles: 18, activePings: 2450, revInr: 4200 },
  { day: '02 Dec', vehicles: 22, activePings: 3120, revInr: 5800 },
  { day: '03 Dec', vehicles: 25, activePings: 3890, revInr: 6400 },
  { day: '04 Dec', vehicles: 29, activePings: 4410, revInr: 7900 },
  { day: '05 Dec', vehicles: 27, activePings: 4120, revInr: 7200 },
  { day: '06 Dec', vehicles: 33, activePings: 5280, revInr: 8900 },
  { day: '07 Dec', vehicles: 38, activePings: 6150, revInr: 10400 },
];

const CHART_30D = [
  { day: 'Wk 1', vehicles: 14, activePings: 1920, revInr: 3100 },
  { day: 'Wk 2', vehicles: 20, activePings: 2840, revInr: 4950 },
  { day: 'Wk 3', vehicles: 26, activePings: 3910, revInr: 6800 },
  { day: 'Wk 4', vehicles: 38, activePings: 6150, revInr: 10400 },
];

export function OverviewSection({
  admins,
  fleets,
  vehicles,
  onNavigate,
}: OverviewSectionProps) {
  const [chartRange, setChartRange] = useState<'7d' | '30d'>('7d');
  const [hoverIdx, setHoverIdx] = useState<number>(3);
  const [billingScope, setBillingScope] = useState<'Monthly' | 'Lifetime'>('Monthly');
  const [hoverBarIdx, setHoverBarIdx] = useState<number | null>(null);

  const allAccounts = [...admins, ...fleets];
  const activeAccounts = allAccounts.filter((u) => u.status === 'active');
  const suspendedAccounts = allAccounts.filter((u) => u.status === 'suspended');

  const activeTrackers = vehicles.filter((v) => v.status === 'active');
  const inactiveTrackers = vehicles.filter((v) => v.status !== 'active');

  const adminPoolTotal = admins.reduce((sum, a) => sum + a.license.maxVehicles, 0);
  const fleetLicensedTotal = fleets.reduce((sum, f) => sum + f.license.maxVehicles, 0);
  const estMonthlyRevenue = fleetLicensedTotal * 149;

  const series = chartRange === '7d' ? CHART_7D : CHART_30D;
  const activePoint = series[Math.min(hoverIdx, series.length - 1)];

  // Build crisp SVG polyline points scaled cleanly across 720x190 canvas
  const maxY = 7000;
  const chartW = 720;
  const chartH = 190;
  const pts = series.map((item, idx) => {
    const x = 36 + (idx / Math.max(1, series.length - 1)) * (chartW - 72);
    const y = chartH - 22 - (item.activePings / maxY) * (chartH - 42);
    return { x, y, ...item };
  });
  const lineStr = pts.map((p) => `${p.x},${p.y}`).join(' ');
  const areaStr = `M ${pts[0].x},${chartH - 22} L ${lineStr.replace(/ /g, ' L ')} L ${pts[pts.length - 1].x},${chartH - 22} Z`;

  return (
    <div className="space-y-5">
      {/* Row 1: 4 Illustrated KPI Cards (clean, fast, interactive) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Users */}
        <button
          type="button"
          onClick={() => onNavigate('users')}
          className="text-left bg-white border border-slate-200 rounded-xl p-4 shadow-sm hover:border-[#1467e8] hover:shadow transition-all flex items-center justify-between gap-3 cursor-pointer"
        >
          <svg viewBox="0 0 48 48" className="w-12 h-12 shrink-0" aria-hidden="true">
            <circle cx="24" cy="15" r="7" fill="#FDBA74" />
            <path d="M12 40c0-6.8 5.4-12 12-12s12 5.2 12 12z" fill="#1D4ED8" />
            <path d="M22 28l2 9 2-9z" fill="#EF4444" />
          </svg>
          <div className="text-right space-y-0.5">
            <div className="text-xs font-semibold text-slate-600">Total Users</div>
            <div className="font-display text-lg font-bold text-[#1467e8]">{allAccounts.length}</div>
            <div className="text-[11px] font-medium text-slate-500">Active Users</div>
            <div className="text-sm font-bold text-emerald-600">{activeAccounts.length}</div>
          </div>
        </button>

        {/* KPI 2: Trackers */}
        <button
          type="button"
          onClick={() => onNavigate('trackers')}
          className="text-left bg-white border border-slate-200 rounded-xl p-4 shadow-sm hover:border-[#1467e8] hover:shadow transition-all flex items-center justify-between gap-3 cursor-pointer"
        >
          <svg viewBox="0 0 48 48" className="w-12 h-12 shrink-0" aria-hidden="true">
            <rect x="11" y="8" width="26" height="32" rx="3" fill="#475569" />
            <rect x="14" y="12" width="20" height="25" rx="1.5" fill="#FFFFFF" />
            <rect x="19" y="6" width="10" height="4" rx="1" fill="#94A3B8" />
            <path d="M17 19h14M17 24h14M17 29h10" stroke="#1467E8" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <div className="text-right space-y-0.5">
            <div className="text-xs font-semibold text-slate-600">Active Trackers</div>
            <div className="font-display text-lg font-bold text-[#1467e8]">{activeTrackers.length}</div>
            <div className="text-[11px] font-medium text-slate-500">Total Trackers</div>
            <div className="text-sm font-bold text-emerald-600">{vehicles.length}</div>
          </div>
        </button>

        {/* KPI 3: Licenses */}
        <button
          type="button"
          onClick={() => onNavigate('users')}
          className="text-left bg-white border border-slate-200 rounded-xl p-4 shadow-sm hover:border-[#1467e8] hover:shadow transition-all flex items-center justify-between gap-3 cursor-pointer"
        >
          <svg viewBox="0 0 48 48" className="w-12 h-12 shrink-0" aria-hidden="true">
            <rect x="9" y="9" width="22" height="28" rx="3" fill="#F1F5F9" stroke="#475569" strokeWidth="1.6" />
            <path d="M14 16h12M14 21h12M14 26h8" stroke="#64748B" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="33" cy="32" r="8" fill="#16A34A" />
            <path d="M29.5 32l2.3 2.3 4.4-4.4" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div className="text-right space-y-0.5">
            <div className="text-xs font-semibold text-slate-600">Total Licenses</div>
            <div className="font-display text-lg font-bold text-[#1467e8]">
              {fleetLicensedTotal}/{adminPoolTotal || fleetLicensedTotal}
            </div>
            <div className="text-[11px] font-medium text-slate-500">Active Used</div>
            <div className="text-sm font-bold text-emerald-600">
              {activeTrackers.length}/{fleetLicensedTotal}
            </div>
          </div>
        </button>

        {/* KPI 4: Billing Summary */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex items-center justify-between gap-3">
          <div className="space-y-2">
            <svg viewBox="0 0 48 48" className="w-10 h-10" aria-hidden="true">
              <rect x="9" y="8" width="21" height="26" rx="3" fill="#F8FAFC" stroke="#475569" strokeWidth="1.6" />
              <path d="M13 15h12M13 20h10" stroke="#64748B" strokeWidth="1.8" strokeLinecap="round" />
              <circle cx="32" cy="30" r="8" fill="#FACC15" />
              <path d="M32 26v4l3 2" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <button
              type="button"
              onClick={() => setBillingScope((s) => (s === 'Monthly' ? 'Lifetime' : 'Monthly'))}
              className="px-2.5 py-0.5 rounded bg-[#061a31] hover:bg-[#1467e8] text-white text-[10px] font-bold transition-colors cursor-pointer"
            >
              {billingScope} ↻
            </button>
          </div>
          <div className="text-right space-y-0.5">
            <div className="text-xs font-semibold text-slate-600">Plan Value</div>
            <div className="font-display text-lg font-bold text-[#1467e8]">
              INR {(billingScope === 'Monthly' ? estMonthlyRevenue : estMonthlyRevenue * 12).toLocaleString('en-IN')}
            </div>
            <div className="text-[11px] font-medium text-slate-500">Rate / Truck</div>
            <div className="text-sm font-bold text-emerald-600">INR 149 / mo</div>
          </div>
        </div>
      </div>

      {/* Row 2: Interactive Performance & Telemetry Graph */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-base text-[#102c4a]">
              Fleet Activity &amp; Licensing Trend
            </h2>
            <p className="text-xs text-slate-500">
              Hover over any point to inspect daily pings, active vehicles, and estimated billing.
            </p>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setChartRange('7d');
                setHoverIdx(3);
              }}
              className={`px-3 py-1 rounded-md cursor-pointer transition-colors ${
                chartRange === '7d' ? 'bg-white text-[#102c4a] shadow-sm' : 'text-slate-600'
              }`}
            >
              Last 7 Days
            </button>
            <button
              type="button"
              onClick={() => {
                setChartRange('30d');
                setHoverIdx(2);
              }}
              className={`px-3 py-1 rounded-md cursor-pointer transition-colors ${
                chartRange === '30d' ? 'bg-white text-[#102c4a] shadow-sm' : 'text-slate-600'
              }`}
            >
              Monthly
            </button>
          </div>
        </div>

        {/* Crisp Zero-Dependency Interactive SVG Area Graph */}
        <div className="relative w-full">
          <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-52 overflow-visible">
            <defs>
              <linearGradient id="gyAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1467e8" stopOpacity="0.26" />
                <stop offset="100%" stopColor="#1467e8" stopOpacity="0.03" />
              </linearGradient>
            </defs>

            {/* Horizontal gridlines */}
            {[0.25, 0.5, 0.75, 1].map((step) => {
              const y = chartH - 22 - step * (chartH - 42);
              return (
                <line
                  key={step}
                  x1={32}
                  y1={y}
                  x2={chartW - 24}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray="3 3"
                />
              );
            })}

            <path d={areaStr} fill="url(#gyAreaGrad)" />
            <polyline
              fill="none"
              stroke="#1467e8"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={lineStr}
            />

            {pts.map((p, idx) => {
              const active = idx === hoverIdx;
              return (
                <g key={p.day} onMouseEnter={() => setHoverIdx(idx)} className="cursor-pointer">
                  {/* Invisible wider hover hit column */}
                  <rect x={p.x - 24} y={0} width={48} height={chartH} fill="transparent" />
                  {active && (
                    <line
                      x1={p.x}
                      y1={12}
                      x2={p.x}
                      y2={chartH - 22}
                      stroke="#FF7A00"
                      strokeDasharray="3 3"
                    />
                  )}
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={active ? 6 : 4}
                    fill={active ? '#FF7A00' : '#FFFFFF'}
                    stroke={active ? '#FFFFFF' : '#1467e8'}
                    strokeWidth={2.5}
                  />
                  <text
                    x={p.x}
                    y={chartH - 4}
                    textAnchor="middle"
                    className="text-[11px] fill-slate-500"
                  >
                    {p.day}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Floating Summary Card inside Chart */}
          {activePoint && (
            <div className="sm:absolute sm:top-3 sm:right-6 bg-white/95 border border-slate-200 rounded-xl px-4 py-2.5 shadow-md text-xs space-y-1 backdrop-blur">
              <div className="font-bold text-[#102c4a]">{activePoint.day}</div>
              <div className="flex items-center justify-between gap-6 text-slate-600">
                <span>Active Trackers</span>
                <strong className="text-[#1467e8]">{activePoint.vehicles}</strong>
              </div>
              <div className="flex items-center justify-between gap-6 text-slate-600">
                <span>Synced GPS Pings</span>
                <strong className="text-[#102c4a]">{activePoint.activePings.toLocaleString()}</strong>
              </div>
              <div className="flex items-center justify-between gap-6 text-slate-600">
                <span>Daily Plan Value</span>
                <strong className="text-emerald-700">INR {activePoint.revInr.toLocaleString('en-IN')}</strong>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Row 3: 4 Bottom Operational Cards (matching Reference Screenshot 2) */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Top Active Users */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display font-bold text-sm text-[#102c4a]">Top Active Users</h3>
            <button
              type="button"
              onClick={() => onNavigate('users')}
              className="text-[11px] font-semibold text-[#1467e8] hover:underline cursor-pointer"
            >
              Manage →
            </button>
          </div>
          <div className="rounded-lg overflow-hidden border border-slate-200 text-xs">
            <div className="grid grid-cols-2 px-3 py-2 bg-[#7cd97c] text-[#0b3b0b] font-bold">
              <span>Username</span>
              <span className="text-right">Quota / Role</span>
            </div>
            <div className="divide-y divide-slate-100">
              {activeAccounts.slice(0, 5).map((u, idx) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => onNavigate('users')}
                  className={`w-full grid grid-cols-2 px-3 py-2 text-left hover:bg-emerald-50 cursor-pointer ${
                    idx % 2 === 1 ? 'bg-emerald-50/45' : 'bg-white'
                  }`}
                >
                  <span className="font-mono font-semibold text-[#102c4a] truncate">@{u.username}</span>
                  <span className="text-right text-slate-600">
                    {u.role} · {u.license.usedVehicles}/{u.license.maxVehicles}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Card 2: Inactive / Needs Attention Users */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display font-bold text-sm text-[#102c4a]">Inactive / Watchlist</h3>
            <button
              type="button"
              onClick={() => onNavigate('users')}
              className="text-[11px] font-semibold text-[#1467e8] hover:underline cursor-pointer"
            >
              Review →
            </button>
          </div>
          <div className="rounded-lg overflow-hidden border border-slate-200 text-xs flex-1">
            <div className="grid grid-cols-2 px-3 py-2 bg-[#ef8b8b] text-[#4a0e0e] font-bold">
              <span>Username</span>
              <span className="text-right">Status</span>
            </div>
            {suspendedAccounts.length === 0 ? (
              <div className="p-4 text-center text-slate-500 space-y-1">
                <div className="font-semibold text-emerald-700">All accounts healthy</div>
                <div>No suspended users right now.</div>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {suspendedAccounts.slice(0, 5).map((u, idx) => (
                  <div
                    key={u.id}
                    className={`grid grid-cols-2 px-3 py-2 ${
                      idx % 2 === 1 ? 'bg-rose-50/60' : 'bg-white'
                    }`}
                  >
                    <span className="font-mono font-semibold text-[#102c4a] truncate">@{u.username}</span>
                    <span className="text-right text-rose-700 font-semibold">Suspended</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Card 3: Top Active Trackers Bar Chart */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display font-bold text-sm text-[#102c4a]">Top Active Trackers</h3>
            <button
              type="button"
              onClick={() => onNavigate('trackers')}
              className="text-[11px] font-semibold text-[#1467e8] hover:underline cursor-pointer"
            >
              All →
            </button>
          </div>

          <div className="flex items-end justify-around gap-2 h-36 pt-4 px-2 border-b border-slate-200">
            {(activeTrackers.length > 0 ? activeTrackers.slice(0, 6) : vehicles.slice(0, 4)).map(
              (v, idx) => {
                const heightPct = 38 + ((idx * 17 + v.registrationNumber.length * 9) % 58);
                return (
                  <div
                    key={v.vehicleId}
                    onMouseEnter={() => setHoverBarIdx(idx)}
                    onMouseLeave={() => setHoverBarIdx(null)}
                    className="flex-1 flex flex-col items-center gap-1 group cursor-pointer"
                  >
                    {hoverBarIdx === idx && (
                      <span className="text-[10px] font-bold text-[#1467e8]">
                        {v.registrationNumber.slice(-4)}
                      </span>
                    )}
                    <div
                      className="w-full max-w-[20px] rounded-t bg-[#2f7ef7] group-hover:bg-[#FF7A00] transition-all"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                );
              }
            )}
          </div>
          <div className="pt-2 flex justify-between text-[10px] text-slate-500">
            <span>Synced vehicles ({activeTrackers.length})</span>
            <span>Code pairing live</span>
          </div>
        </div>

        {/* Card 4: Inactive / Idle Trackers Bar Chart */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display font-bold text-sm text-[#102c4a]">Idle / Inactive Trackers</h3>
            <button
              type="button"
              onClick={() => onNavigate('trackers')}
              className="text-[11px] font-semibold text-[#1467e8] hover:underline cursor-pointer"
            >
              Inspect →
            </button>
          </div>

          {inactiveTrackers.length === 0 ? (
            <div className="h-36 flex flex-col items-center justify-center text-center text-xs text-slate-500 bg-slate-50 rounded-lg p-3">
              <strong className="text-emerald-700 mb-1">0 Idle / Inactive</strong>
              <span>Every licensed tracker is currently active.</span>
            </div>
          ) : (
            <div className="flex items-end justify-around gap-2 h-36 pt-4 px-2 border-b border-slate-200">
              {inactiveTrackers.slice(0, 6).map((v, idx) => {
                const heightPct = 35 + ((idx * 23) % 55);
                return (
                  <div key={v.vehicleId} className="flex-1 flex flex-col items-center gap-1">
                    <div
                      className="w-full max-w-[20px] rounded-t bg-[#e1554e]"
                      style={{ height: `${heightPct}%` }}
                      title={v.registrationNumber}
                    />
                  </div>
                );
              })}
            </div>
          )}
          <div className="pt-2 flex justify-between text-[10px] text-slate-500">
            <span>Inactive count: {inactiveTrackers.length}</span>
            <span>Release unused slots</span>
          </div>
        </div>
      </div>
    </div>
  );
}
