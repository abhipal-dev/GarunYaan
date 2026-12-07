'use client';

import React, { useState } from 'react';
import { Plus, Search, KeyRound, Copy, Check, Trash2, Power, X } from 'lucide-react';
import { getStoredToken } from '@/lib/session';
import type { AuthUser, LicensedVehicle } from '@shared/types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

interface TrackersManagementSectionProps {
  fleets: AuthUser[];
  vehicles: LicensedVehicle[];
  onRefresh: () => Promise<void>;
  onMessage: (notice: string, isError?: boolean) => void;
  t: (key: string, fallback: string) => string;
}

export function TrackersManagementSection({
  fleets,
  vehicles,
  onRefresh,
  onMessage,
  t,
}: TrackersManagementSectionProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [showAdd, setShowAdd] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // New tracker form
  const [targetFleetId, setTargetFleetId] = useState(fleets[0]?.fleetId || '');
  const [regNo, setRegNo] = useState('');
  const [vehicleLabel, setVehicleLabel] = useState('');
  const [driverName, setDriverName] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [saving, setSaving] = useState(false);

  const handleCopyCode = (vehicleId: string, code: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopiedId(vehicleId);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleAddTracker = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const token = getStoredToken();

    try {
      const payload: Record<string, string> = {
        registrationNumber: regNo,
        vehicleLabel,
        driverName,
        targetFleetId: targetFleetId || fleets[0]?.fleetId || '',
      };
      if (driverPhone.trim()) payload.driverPhone = driverPhone.trim();

      const res = await fetch(`${API_BASE}/v1/vehicles`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        onMessage(json.error || 'Could not register tracker', true);
        return;
      }

      onMessage(`Tracker ${json.vehicle.registrationNumber} added (Pair: ${json.vehicle.pairingCode}).`);
      setRegNo('');
      setVehicleLabel('');
      setDriverName('');
      setDriverPhone('');
      setShowAdd(false);
      await onRefresh();
    } catch {
      onMessage('Cannot reach backend server on port 4000.', true);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleTracker = async (v: LicensedVehicle) => {
    const token = getStoredToken();
    const nextStatus = v.status === 'active' ? 'inactive' : 'active';
    try {
      const res = await fetch(`${API_BASE}/v1/vehicles/${v.vehicleId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) {
        const json = await res.json();
        onMessage(json.error || 'Could not update tracker status', true);
        return;
      }
      onMessage(`${v.registrationNumber} is now ${nextStatus}.`);
      await onRefresh();
    } catch {
      onMessage('Unable to update tracker.', true);
    }
  };

  const handleRemoveTracker = async (v: LicensedVehicle) => {
    const token = getStoredToken();
    try {
      const res = await fetch(`${API_BASE}/v1/vehicles/${v.vehicleId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const json = await res.json();
        onMessage(json.error || 'Could not remove tracker', true);
        return;
      }
      onMessage(`Removed tracker ${v.registrationNumber} and freed 1 license slot.`);
      await onRefresh();
    } catch {
      onMessage('Unable to remove tracker.', true);
    }
  };

  const filtered = vehicles.filter((v) => {
    if (statusFilter !== 'all' && v.status !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      v.registrationNumber.toLowerCase().includes(q) ||
      v.vehicleLabel.toLowerCase().includes(q) ||
      v.fleetName.toLowerCase().includes(q) ||
      v.driverName.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {(['all', 'active', 'inactive'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer transition-colors ${
                statusFilter === status
                  ? 'bg-[#061a31] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`${t('SEARCH', 'Search')} plate, driver, fleet...`}
              className="pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs sm:text-sm outline-none focus:border-[#1467e8]"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowAdd((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF7A00] hover:bg-[#EA580C] text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t('ADD_VEHICLE', 'Add Tracker / Vehicle')}</span>
          </button>
        </div>
      </div>

      {/* Add Tracker Form */}
      {showAdd && (
        <form
          onSubmit={handleAddTracker}
          className="bg-white border border-orange-200 rounded-2xl p-5 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-[#102c4a]">
              {t('ADD_VEHICLE', 'Add Tracker / Vehicle')}
            </h3>
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-sm">
            <select
              required
              value={targetFleetId || fleets[0]?.fleetId || ''}
              onChange={(e) => setTargetFleetId(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 bg-white outline-none focus:border-[#1467e8]"
            >
              {fleets.map((f) => (
                <option key={f.fleetId} value={f.fleetId}>
                  {f.fleetName} ({f.license.usedVehicles}/{f.license.maxVehicles})
                </option>
              ))}
            </select>
            <input
              required
              value={regNo}
              onChange={(e) => setRegNo(e.target.value)}
              placeholder="Plate (UP-80-GY-2040)"
              className="px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#1467e8]"
            />
            <input
              required
              value={vehicleLabel}
              onChange={(e) => setVehicleLabel(e.target.value)}
              placeholder="Model (Tata Ace / Bus)"
              className="px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#1467e8]"
            />
            <input
              required
              value={driverName}
              onChange={(e) => setDriverName(e.target.value)}
              placeholder="Driver Name"
              className="px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#1467e8]"
            />
            <input
              value={driverPhone}
              onChange={(e) => setDriverPhone(e.target.value)}
              placeholder="Driver Phone (optional)"
              className="px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#1467e8]"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-600 cursor-pointer"
            >
              {t('CANCEL', 'Cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-[#061a31] hover:bg-[#0e2d52] text-white text-xs font-bold cursor-pointer"
            >
              {saving ? 'Saving...' : t('SAVE', 'Save')}
            </button>
          </div>
        </form>
      )}

      {/* Trackers Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Vehicle / Tracker</th>
                <th className="px-5 py-3.5">Fleet Workspace</th>
                <th className="px-5 py-3.5">Assigned Driver</th>
                <th className="px-5 py-3.5">App Pairing Code</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-sm text-slate-500">
                    No matching trackers found.
                  </td>
                </tr>
              )}
              {filtered.map((v) => {
                const isCopied = copiedId === v.vehicleId;
                return (
                  <tr key={v.vehicleId} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <div className="font-bold text-[#102c4a]">{v.registrationNumber}</div>
                      <div className="text-xs text-slate-500">{v.vehicleLabel}</div>
                    </td>
                    <td className="px-5 py-4 text-xs font-semibold text-slate-700">{v.fleetName}</td>
                    <td className="px-5 py-4 text-xs text-slate-700">
                      <div>{v.driverName}</div>
                      {v.driverPhone && <div className="text-slate-500">{v.driverPhone}</div>}
                    </td>
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => handleCopyCode(v.vehicleId, v.pairingCode)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-orange-50 hover:bg-orange-100 border border-orange-200 font-mono text-xs font-bold text-[#EA580C] cursor-pointer"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>{v.pairingCode}</span>
                        {isCopied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      </button>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                          v.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {v.status === 'active' ? t('ACTIVE', 'Active') : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap space-x-1.5">
                      <button
                        type="button"
                        title={v.status === 'active' ? 'Pause tracker' : 'Activate tracker'}
                        onClick={() => handleToggleTracker(v)}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                      >
                        <Power className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Remove tracker"
                        onClick={() => handleRemoveTracker(v)}
                        className="p-1.5 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
