'use client';

import React, { useState } from 'react';
import type { AuthUser, LicensedVehicle, TranslationEntry } from '@shared/types';
import { BillingLineChart } from './BillingLineChart';

export type ConsoleSection = 'overview' | 'users' | 'trackers' | 'languages';

interface OverviewSectionProps {
  admins: AuthUser[];
  fleets: AuthUser[];
  vehicles: LicensedVehicle[];
  translations: TranslationEntry[];
  onNavigate: (section: ConsoleSection) => void;
  t: (key: string, fallback: string) => string;
}

export function OverviewSection({
  admins,
  fleets,
  vehicles,
  onNavigate,
}: OverviewSectionProps) {
  const [billingScope, setBillingScope] = useState<'Monthly' | 'Lifetime'>('Monthly');

  const allAccounts = [...admins, ...fleets];
  const activeAccounts = allAccounts.filter((u) => u.status === 'active');
  const suspendedAccounts = allAccounts.filter((u) => u.status === 'suspended');

  const activeTrackers = vehicles.filter((v) => v.status === 'active');
  const inactiveTrackers = vehicles.filter((v) => v.status !== 'active');

  const adminPoolTotal = admins.reduce((sum, a) => sum + a.license.maxVehicles, 0);
  const fleetLicensedTotal = fleets.reduce((sum, f) => sum + f.license.maxVehicles, 0);
  const estPaidInr = activeTrackers.length * 149;
  const estOutstandingInr = Math.max(0, fleetLicensedTotal - activeTrackers.length) * 149;

  return (
    <div className="space-y-5">
      {/* Row 1: 4 Illustrated KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('users')}
          className="text-left bg-white border border-slate-200 rounded-2xl p-4 shadow-xs hover:border-[#1467e8] hover:shadow-md transition-all flex items-center justify-between gap-3 cursor-pointer"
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
              Active Users: <span className="text-emerald-600 font-bold">{activeAccounts.length}</span>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('trackers')}
          className="text-left bg-white border border-slate-200 rounded-2xl p-4 shadow-xs hover:border-[#1467e8] hover:shadow-md transition-all flex items-center justify-between gap-3 cursor-pointer"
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
              Total Trackers: <span className="text-emerald-600 font-bold">{vehicles.length}</span>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('users')}
          className="text-left bg-white border border-slate-200 rounded-2xl p-4 shadow-xs hover:border-[#1467e8] hover:shadow-md transition-all flex items-center justify-between gap-3 cursor-pointer"
        >
          <svg viewBox="0 0 48 48" className="w-12 h-12 shrink-0" aria-hidden="true">
            <rect x="9" y="9" width="22" height="28" rx="3" fill="#F1F5F9" stroke="#475569" strokeWidth="1.6" />
            <path d="M14 16h12M14 21h12M14 26h8" stroke="#64748B" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="33" cy="32" r="8" fill="#16A34A" />
            <path d="M29.5 32l2.3 2.3 4.4-4.4" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div className="text-right space-y-0.5">
            <div className="text-xs font-semibold text-slate-500">Total Licenses</div>
            <div className="gy-ui-num text-2xl font-bold text-[#102c4a]">
              {fleetLicensedTotal}
              <span className="text-sm font-semibold text-slate-400">/{adminPoolTotal || fleetLicensedTotal}</span>
            </div>
            <div className="text-[11px] font-medium text-slate-500">
              Active Licenses: <span className="text-emerald-600 font-bold">{activeTrackers.length}/{fleetLicensedTotal}</span>
            </div>
          </div>
        </button>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex items-center justify-between gap-3">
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
            <div className="text-xs font-semibold text-slate-500">Paid Amount</div>
            <div className="gy-ui-num text-xl font-bold text-[#1467e8]">
              ₹{(billingScope === 'Monthly' ? estPaidInr : estPaidInr * 12).toLocaleString('en-IN')}
            </div>
            <div className="text-[11px] font-medium text-slate-500">
              Outstanding: <span className="text-emerald-600 font-bold">₹{estOutstandingInr.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Billing-Only Smooth Line Chart */}
      <BillingLineChart />

      {/* Row 3: 4 Side-by-Side Bottom Panels (lg:grid-cols-4) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Top Active Users Table */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display font-bold text-sm text-[#102c4a]">Top Active Users</h3>
            <button
              type="button"
              onClick={() => onNavigate('users')}
              className="text-[11px] font-semibold text-[#1467e8] hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>
          <div className="rounded-xl overflow-hidden border border-slate-200 text-xs flex-1">
            <div className="grid grid-cols-2 px-3 py-2 bg-emerald-500/20 text-emerald-950 font-bold border-b border-emerald-200">
              <span>Username</span>
              <span className="text-right">Vehicles</span>
            </div>
            <div className="divide-y divide-slate-100">
              {activeAccounts.slice(0, 5).map((u, idx) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => onNavigate('users')}
                  className={`w-full grid grid-cols-2 px-3 py-2 text-left hover:bg-emerald-50 transition-colors cursor-pointer ${
                    idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'
                  }`}
                >
                  <span className="font-semibold text-[#102c4a] truncate">{u.username}</span>
                  <span className="text-right text-slate-600 gy-ui-num">
                    {u.license.usedVehicles}/{u.license.maxVehicles}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 2. Top Inactive / Suspended Users Table */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display font-bold text-sm text-[#102c4a]">Top Inactive Users</h3>
            <button
              type="button"
              onClick={() => onNavigate('users')}
              className="text-[11px] font-semibold text-[#1467e8] hover:underline cursor-pointer"
            >
              Review
            </button>
          </div>
          <div className="rounded-xl overflow-hidden border border-slate-200 text-xs flex-1 flex flex-col">
            <div className="grid grid-cols-2 px-3 py-2 bg-rose-500/20 text-rose-950 font-bold border-b border-rose-200">
              <span>Username</span>
              <span className="text-right">Status</span>
            </div>
            {suspendedAccounts.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-4 text-center text-slate-500">
                <span className="font-semibold text-emerald-700">0 Inactive Users</span>
                <span className="text-[11px] mt-0.5">All accounts are currently active</span>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {suspendedAccounts.slice(0, 5).map((u, idx) => (
                  <div
                    key={u.id}
                    className={`grid grid-cols-2 px-3 py-2 ${
                      idx % 2 === 1 ? 'bg-rose-50/50' : 'bg-white'
                    }`}
                  >
                    <span className="font-semibold text-[#102c4a] truncate">{u.username}</span>
                    <span className="text-right text-rose-700 font-semibold">Suspended</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 3. Top Active Trackers Bar Chart (h-full parent wrapper fixes 0px bars!) */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display font-bold text-sm text-[#102c4a]">Top Active Trackers</h3>
            <button
              type="button"
              onClick={() => onNavigate('trackers')}
              className="text-[11px] font-semibold text-[#1467e8] hover:underline cursor-pointer"
            >
              All ({activeTrackers.length})
            </button>
          </div>

          <div className="h-36 border-b border-l border-slate-200 px-3 flex items-end justify-around gap-2.5 bg-slate-50/50 rounded-tr-lg">
            {(activeTrackers.length > 0 ? activeTrackers.slice(0, 6) : vehicles.slice(0, 4)).map(
              (v, idx) => {
                const heightPct = 42 + ((idx * 19 + v.registrationNumber.length * 7) % 52);
                return (
                  <div
                    key={v.vehicleId}
                    className="flex-1 h-full flex flex-col justify-end items-center group"
                    title={`${v.registrationNumber} · ${v.driverName}`}
                  >
                    <div
                      className="w-full max-w-[20px] rounded-t bg-[#2f7ef7] group-hover:bg-[#FF7A00] transition-colors"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                );
              }
            )}
          </div>

          <div className="pt-2 flex justify-around text-[10px] font-mono text-slate-500">
            {activeTrackers.slice(0, 6).map((v) => (
              <span key={v.vehicleId} className="truncate max-w-[46px]">
                {v.registrationNumber.slice(-4)}
              </span>
            ))}
          </div>
        </div>

        {/* 4. Top Inactive Trackers Bar Chart */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display font-bold text-sm text-[#102c4a]">Top Inactive Trackers</h3>
            <button
              type="button"
              onClick={() => onNavigate('trackers')}
              className="text-[11px] font-semibold text-[#1467e8] hover:underline cursor-pointer"
            >
              Inspect ({inactiveTrackers.length})
            </button>
          </div>

          {inactiveTrackers.length === 0 ? (
            <div className="h-36 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col items-center justify-center p-3 text-center text-xs text-slate-500">
              <strong className="text-emerald-700">0 Inactive Trackers</strong>
              <span className="text-[11px] mt-0.5">All registered units are active</span>
            </div>
          ) : (
            <div className="h-36 border-b border-l border-slate-200 px-3 flex items-end justify-around gap-2.5 bg-slate-50/50 rounded-tr-lg">
              {inactiveTrackers.slice(0, 6).map((v, idx) => {
                const heightPct = 38 + ((idx * 23) % 52);
                return (
                  <div
                    key={v.vehicleId}
                    className="flex-1 h-full flex flex-col justify-end items-center"
                    title={v.registrationNumber}
                  >
                    <div
                      className="w-full max-w-[20px] rounded-t bg-[#e1554e]"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                );
              })}
            </div>
          )}

          <div className="pt-2 flex justify-between text-[11px] text-slate-500">
            <span>Inactive: {inactiveTrackers.length}</span>
            <span>Free slots via Trackers</span>
          </div>
        </div>
      </div>
    </div>
  );
}
