'use client';

import React, { useState } from 'react';
import { Users, Truck, KeyRound, IndianRupee } from 'lucide-react';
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
      {/* Row 1: 4 Balanced SaaS KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('users')}
          className="text-left bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:border-[#1467e8] hover:shadow-md transition-all flex flex-col justify-between gap-3 cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Users
            </span>
            <span className="w-9 h-9 rounded-xl bg-blue-50 text-[#1467e8] flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div className="gy-ui-num text-3xl font-bold text-[#102c4a]">{allAccounts.length}</div>
          <div className="text-xs text-slate-500 flex items-center justify-between pt-1 border-t border-slate-100">
            <span>
              Active: <strong className="text-emerald-600">{activeAccounts.length}</strong>
            </span>
            <span>
              Suspended: <strong className="text-rose-600">{suspendedAccounts.length}</strong>
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('trackers')}
          className="text-left bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:border-[#1467e8] hover:shadow-md transition-all flex flex-col justify-between gap-3 cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active Trackers
            </span>
            <span className="w-9 h-9 rounded-xl bg-orange-50 text-[#FF7A00] flex items-center justify-center shrink-0">
              <Truck className="w-4 h-4" />
            </span>
          </div>
          <div className="gy-ui-num text-3xl font-bold text-[#102c4a]">{activeTrackers.length}</div>
          <div className="text-xs text-slate-500 flex items-center justify-between pt-1 border-t border-slate-100">
            <span>
              Total Registered: <strong className="text-[#1467e8]">{vehicles.length}</strong>
            </span>
            <span>
              Idle: <strong>{inactiveTrackers.length}</strong>
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('users')}
          className="text-left bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:border-[#1467e8] hover:shadow-md transition-all flex flex-col justify-between gap-3 cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Licenses
            </span>
            <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <KeyRound className="w-4 h-4" />
            </span>
          </div>
          <div className="gy-ui-num text-3xl font-bold text-[#102c4a]">
            {fleetLicensedTotal}
            <span className="text-base font-semibold text-slate-400">
              {' '}
              / {adminPoolTotal || fleetLicensedTotal}
            </span>
          </div>
          <div className="text-xs text-slate-500 flex items-center justify-between pt-1 border-t border-slate-100">
            <span>
              Used: <strong className="text-emerald-600">{activeTrackers.length}/{fleetLicensedTotal}</strong>
            </span>
            <span>Admin Pool</span>
          </div>
        </button>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Paid Amount
            </span>
            <button
              type="button"
              onClick={() => setBillingScope((s) => (s === 'Monthly' ? 'Lifetime' : 'Monthly'))}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-[#061a31] hover:text-white text-[#102c4a] text-[11px] font-bold transition-colors cursor-pointer"
            >
              <IndianRupee className="w-3 h-3" />
              <span>{billingScope} ↻</span>
            </button>
          </div>
          <div className="gy-ui-num text-3xl font-bold text-[#1467e8]">
            ₹{(billingScope === 'Monthly' ? estPaidInr : estPaidInr * 12).toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-slate-500 flex items-center justify-between pt-1 border-t border-slate-100">
            <span>
              Outstanding: <strong className="text-[#EA580C]">₹{estOutstandingInr.toLocaleString('en-IN')}</strong>
            </span>
            <span>₹149 / veh</span>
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
