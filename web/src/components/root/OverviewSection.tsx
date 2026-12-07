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
  { day: '01 Dec', vehicles: 18, pings: 2450, revInr: 4200 },
  { day: '02 Dec', vehicles: 22, pings: 3120, revInr: 5800 },
  { day: '03 Dec', vehicles: 25, pings: 3890, revInr: 6400 },
  { day: '04 Dec', vehicles: 29, pings: 4410, revInr: 7900 },
  { day: '05 Dec', vehicles: 27, pings: 4120, revInr: 7200 },
  { day: '06 Dec', vehicles: 33, pings: 5280, revInr: 8900 },
  { day: '07 Dec', vehicles: 38, pings: 6150, revInr: 10400 },
];

const CHART_MONTHLY = [
  { day: 'Week 1', vehicles: 14, pings: 1920, revInr: 3100 },
  { day: 'Week 2', vehicles: 20, pings: 2840, revInr: 4950 },
  { day: 'Week 3', vehicles: 26, pings: 3910, revInr: 6800 },
  { day: 'Week 4', vehicles: 38, pings: 6150, revInr: 10400 },
];

export function OverviewSection({
  admins,
  fleets,
  vehicles,
  onNavigate,
}: OverviewSectionProps) {
  const [chartRange, setChartRange] = useState<'7d' | '30d'>('7d');
  const [metric, setMetric] = useState<'pings' | 'revInr' | 'vehicles'>('revInr');
  const [selectedIdx, setSelectedIdx] = useState<number>(5);
  const [billingScope, setBillingScope] = useState<'Monthly' | 'Lifetime'>('Monthly');

  const allAccounts = [...admins, ...fleets];
  const activeAccounts = allAccounts.filter((u) => u.status === 'active');
  const suspendedAccounts = allAccounts.filter((u) => u.status === 'suspended');

  const activeTrackers = vehicles.filter((v) => v.status === 'active');
  const inactiveTrackers = vehicles.filter((v) => v.status !== 'active');

  const adminPoolTotal = admins.reduce((sum, a) => sum + a.license.maxVehicles, 0);
  const fleetLicensedTotal = fleets.reduce((sum, f) => sum + f.license.maxVehicles, 0);
  const estMonthlyRevenue = fleetLicensedTotal * 149;

  const series = chartRange === '7d' ? CHART_7D : CHART_MONTHLY;
  const clampedIdx = Math.min(selectedIdx, series.length - 1);
  const activeDay = series[clampedIdx];

  const maxMetricVal =
    metric === 'revInr' ? 12000 : metric === 'pings' ? 7000 : 45;

  const yTicks =
    metric === 'revInr'
      ? ['₹12k', '₹8k', '₹4k', '₹0']
      : metric === 'pings'
      ? ['7k', '4.6k', '2.3k', '0']
      : ['45', '30', '15', '0'];

  return (
    <div className="space-y-5">
      {/* Row 1: 4 Illustrated KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Users */}
        <button
          type="button"
          onClick={() => onNavigate('users')}
          className="text-left bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm hover:border-[#1467e8] hover:shadow-md transition-all flex items-center justify-between gap-3 cursor-pointer"
        >
          <svg viewBox="0 0 48 48" className="w-12 h-12 shrink-0" aria-hidden="true">
            <circle cx="24" cy="15" r="7" fill="#FDBA74" />
            <path d="M12 40c0-6.8 5.4-12 12-12s12 5.2 12 12z" fill="#1D4ED8" />
            <path d="M22 28l2 9 2-9z" fill="#EF4444" />
          </svg>
          <div className="text-right space-y-0.5">
            <div className="text-xs font-semibold text-slate-500">Total Users</div>
            <div className="gy-ui-num text-2xl font-bold text-[#102c4a]">{allAccounts.length}</div>
            <div className="text-[11px] font-medium text-slate-500">
              Active: <span className="text-emerald-600 font-bold">{activeAccounts.length}</span>
            </div>
          </div>
        </button>

        {/* KPI 2: Trackers */}
        <button
          type="button"
          onClick={() => onNavigate('trackers')}
          className="text-left bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm hover:border-[#1467e8] hover:shadow-md transition-all flex items-center justify-between gap-3 cursor-pointer"
        >
          <svg viewBox="0 0 48 48" className="w-12 h-12 shrink-0" aria-hidden="true">
            <rect x="11" y="8" width="26" height="32" rx="3" fill="#475569" />
            <rect x="14" y="12" width="20" height="25" rx="1.5" fill="#FFFFFF" />
            <rect x="19" y="6" width="10" height="4" rx="1" fill="#94A3B8" />
            <path d="M17 19h14M17 24h14M17 29h10" stroke="#1467E8" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <div className="text-right space-y-0.5">
            <div className="text-xs font-semibold text-slate-500">Active Trackers</div>
            <div className="gy-ui-num text-2xl font-bold text-[#1467e8]">{activeTrackers.length}</div>
            <div className="text-[11px] font-medium text-slate-500">
              Total Registered: <span className="text-emerald-600 font-bold">{vehicles.length}</span>
            </div>
          </div>
        </button>

        {/* KPI 3: Licenses */}
        <button
          type="button"
          onClick={() => onNavigate('users')}
          className="text-left bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm hover:border-[#1467e8] hover:shadow-md transition-all flex items-center justify-between gap-3 cursor-pointer"
        >
          <svg viewBox="0 0 48 48" className="w-12 h-12 shrink-0" aria-hidden="true">
            <rect x="9" y="9" width="22" height="28" rx="3" fill="#F1F5F9" stroke="#475569" strokeWidth="1.6" />
            <path d="M14 16h12M14 21h12M14 26h8" stroke="#64748B" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="33" cy="32" r="8" fill="#16A34A" />
            <path d="M29.5 32l2.3 2.3 4.4-4.4" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div className="text-right space-y-0.5">
            <div className="text-xs font-semibold text-slate-500">Allotted Licenses</div>
            <div className="gy-ui-num text-2xl font-bold text-[#102c4a]">
              {fleetLicensedTotal}
              <span className="text-sm font-semibold text-slate-400">/{adminPoolTotal || fleetLicensedTotal}</span>
            </div>
            <div className="text-[11px] font-medium text-slate-500">
              In Use: <span className="text-emerald-600 font-bold">{activeTrackers.length}/{fleetLicensedTotal}</span>
            </div>
          </div>
        </button>

        {/* KPI 4: Billing Summary */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm flex items-center justify-between gap-3">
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
              className="px-2.5 py-0.5 rounded-md bg-[#061a31] hover:bg-[#1467e8] text-white text-[10px] font-bold transition-colors cursor-pointer"
            >
              {billingScope} ↻
            </button>
          </div>
          <div className="text-right space-y-0.5">
            <div className="text-xs font-semibold text-slate-500">Plan Value</div>
            <div className="gy-ui-num text-2xl font-bold text-[#102c4a]">
              ₹{(billingScope === 'Monthly' ? estMonthlyRevenue : estMonthlyRevenue * 12).toLocaleString('en-IN')}
            </div>
            <div className="text-[11px] font-medium text-emerald-600 font-semibold">₹149 / vehicle / mo</div>
          </div>
        </div>
      </div>

      {/* Row 2: Crisp Interactive Column Graph (Zero SVG Distortion / Overlap) */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display font-bold text-lg text-[#102c4a]">
              Fleet Activity &amp; Revenue Overview
            </h2>
            {/* Clean Inline Selected Day Inspector — never collides with bars */}
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="px-2.5 py-0.5 rounded-md bg-[#061a31] text-white font-bold">
                {activeDay.day}
              </span>
              <span className="text-slate-600">
                Vehicles: <strong className="gy-ui-num text-[#102c4a]">{activeDay.vehicles}</strong>
              </span>
              <span className="text-slate-600">
                GPS Pings: <strong className="gy-ui-num text-[#1467e8]">{activeDay.pings.toLocaleString()}</strong>
              </span>
              <span className="text-slate-600">
                Billing: <strong className="gy-ui-num text-emerald-700">₹{activeDay.revInr.toLocaleString('en-IN')}</strong>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Metric Toggle */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
              {[
                { id: 'revInr', label: 'Billing ₹' },
                { id: 'pings', label: 'GPS Pings' },
                { id: 'vehicles', label: 'Vehicles' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMetric(m.id as typeof metric)}
                  className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                    metric === m.id ? 'bg-white text-[#102c4a] shadow-sm' : 'text-slate-600 hover:text-[#102c4a]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Range Toggle */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setChartRange('7d');
                  setSelectedIdx(5);
                }}
                className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                  chartRange === '7d' ? 'bg-white text-[#102c4a] shadow-sm' : 'text-slate-600'
                }`}
              >
                7 Days
              </button>
              <button
                type="button"
                onClick={() => {
                  setChartRange('30d');
                  setSelectedIdx(2);
                }}
                className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                  chartRange === '30d' ? 'bg-white text-[#102c4a] shadow-sm' : 'text-slate-600'
                }`}
              >
                Monthly
              </button>
            </div>
          </div>
        </div>

        {/* Clean Flexbox Column Chart Area */}
        <div className="flex gap-3 pt-2">
          {/* Y-Axis Scale */}
          <div className="w-10 flex flex-col justify-between text-right text-[11px] font-medium text-slate-400 pb-7 select-none">
            {yTicks.map((lbl) => (
              <span key={lbl}>{lbl}</span>
            ))}
          </div>

          {/* Interactive Bars */}
          <div className="flex-1 flex flex-col">
            <div className="h-44 border-b border-l border-slate-200 px-3 sm:px-6 flex items-end justify-around gap-3 bg-gradient-to-t from-slate-50/60 to-transparent rounded-tr-xl">
              {series.map((item, idx) => {
                const rawVal = item[metric];
                const pct = Math.max(12, Math.min(96, Math.round((rawVal / maxMetricVal) * 100)));
                const isSelected = idx === clampedIdx;

                return (
                  <button
                    key={item.day}
                    type="button"
                    onMouseEnter={() => setSelectedIdx(idx)}
                    onClick={() => setSelectedIdx(idx)}
                    className="flex-1 max-w-[74px] h-full flex flex-col justify-end items-center gap-1.5 pb-0.5 group cursor-pointer"
                  >
                    <span
                      className={`gy-ui-num text-[11px] font-bold transition-opacity ${
                        isSelected ? 'text-[#EA580C] opacity-100' : 'text-slate-500 opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      {metric === 'revInr' ? `₹${(rawVal / 1000).toFixed(1)}k` : rawVal.toLocaleString()}
                    </span>

                    <div
                      className={`w-full max-w-[42px] rounded-t-lg transition-all duration-300 ${
                        isSelected
                          ? 'bg-gradient-to-t from-[#FF7A00] to-[#FF9E44] shadow-md'
                          : 'bg-gradient-to-t from-[#1467e8] to-[#569eff] group-hover:from-[#0f52be] group-hover:to-[#3b8df7]'
                      }`}
                      style={{ height: `${pct}%` }}
                    />
                  </button>
                );
              })}
            </div>

            {/* X-Axis Dates */}
            <div className="px-3 sm:px-6 pt-2.5 flex justify-around gap-3">
              {series.map((item, idx) => (
                <button
                  key={item.day}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`flex-1 max-w-[74px] text-center text-[11px] font-semibold cursor-pointer ${
                    idx === clampedIdx ? 'text-[#102c4a]' : 'text-slate-500'
                  }`}
                >
                  {item.day}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: 4 Bottom Operational Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Top Active Users */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm flex flex-col">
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
          <div className="rounded-xl overflow-hidden border border-slate-200 text-xs">
            <div className="grid grid-cols-2 px-3 py-2 bg-emerald-100 text-emerald-950 font-bold">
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
                    idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'
                  }`}
                >
                  <span className="font-mono font-semibold text-[#102c4a] truncate">@{u.username}</span>
                  <span className="text-right text-slate-600 gy-ui-num">
                    {u.role} · {u.license.usedVehicles}/{u.license.maxVehicles}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Card 2: Inactive / Watchlist Users */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm flex flex-col">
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
          <div className="rounded-xl overflow-hidden border border-slate-200 text-xs flex-1">
            <div className="grid grid-cols-2 px-3 py-2 bg-rose-100 text-rose-950 font-bold">
              <span>Username</span>
              <span className="text-right">Status</span>
            </div>
            {suspendedAccounts.length === 0 ? (
              <div className="p-5 text-center text-slate-500 space-y-1">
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

        {/* Card 3: Top Active Trackers */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm flex flex-col justify-between">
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

          <div className="flex items-end justify-around gap-2 h-32 pt-3 px-2 border-b border-slate-200">
            {(activeTrackers.length > 0 ? activeTrackers.slice(0, 6) : vehicles.slice(0, 4)).map(
              (v, idx) => {
                const heightPct = 38 + ((idx * 17 + v.registrationNumber.length * 9) % 56);
                return (
                  <div
                    key={v.vehicleId}
                    className="flex-1 flex flex-col items-center gap-1 group cursor-pointer"
                    title={v.registrationNumber}
                  >
                    <div
                      className="w-full max-w-[22px] rounded-t-md bg-[#2f7ef7] group-hover:bg-[#FF7A00] transition-colors"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                );
              }
            )}
          </div>
          <div className="pt-2 flex justify-between text-[11px] text-slate-500">
            <span>Synced vehicles ({activeTrackers.length})</span>
            <span>6-digit pairing live</span>
          </div>
        </div>

        {/* Card 4: Idle / Inactive Trackers */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm flex flex-col justify-between">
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
            <div className="h-32 flex flex-col items-center justify-center text-center text-xs text-slate-500 bg-slate-50 rounded-xl p-3">
              <strong className="text-emerald-700 mb-1">0 Idle / Inactive</strong>
              <span>Every licensed tracker is active.</span>
            </div>
          ) : (
            <div className="flex items-end justify-around gap-2 h-32 pt-3 px-2 border-b border-slate-200">
              {inactiveTrackers.slice(0, 6).map((v, idx) => {
                const heightPct = 35 + ((idx * 23) % 55);
                return (
                  <div key={v.vehicleId} className="flex-1 flex flex-col items-center gap-1">
                    <div
                      className="w-full max-w-[22px] rounded-t-md bg-[#e1554e]"
                      style={{ height: `${heightPct}%` }}
                      title={v.registrationNumber}
                    />
                  </div>
                );
              })}
            </div>
          )}
          <div className="pt-2 flex justify-between text-[11px] text-slate-500">
            <span>Inactive count: {inactiveTrackers.length}</span>
            <span>Release unused slots</span>
          </div>
        </div>
      </div>
    </div>
  );
}
