'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import type { ColumnDef, RowSelectionState } from '@tanstack/react-table';
import { KeyRound, Copy, Check, Search, Plus, X, ArrowRightLeft } from 'lucide-react';
import type { AuthUser, LicensedVehicle } from '@shared/types';
import { DataTable } from '@/components/ui/DataTable';
import { getStoredToken } from '@/lib/session';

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
  const [selectedUserId, setSelectedUserId] = useState<string>(fleets[0]?.id || 'all');
  const [userSearch, setUserSearch] = useState('');
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Add vehicle modal
  const [showAdd, setShowAdd] = useState(false);
  const [regNo, setRegNo] = useState('');
  const [vehicleLabel, setVehicleLabel] = useState('');
  const [driverName, setDriverName] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [saving, setSaving] = useState(false);

  // Move tracker modal
  const [showMove, setShowMove] = useState(false);
  const [moveTargetFleetId, setMoveTargetFleetId] = useState('');

  const selectedFleetUser = fleets.find((u) => u.id === selectedUserId) || null;

  const filteredUsers = fleets.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      u.username.toLowerCase().includes(q) ||
      u.fleetName.toLowerCase().includes(q) ||
      u.fullName.toLowerCase().includes(q)
    );
  });

  const scopedVehicles = useMemo(() => {
    if (!selectedFleetUser || selectedUserId === 'all') return vehicles;
    return vehicles.filter((v) => v.fleetId === selectedFleetUser.fleetId);
  }, [vehicles, selectedFleetUser, selectedUserId]);

  const selectedVehicleIds = useMemo(
    () => Object.keys(rowSelection).filter((id) => rowSelection[id]),
    [rowSelection]
  );

  const handleCopyCode = (vehicleId: string, code: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopiedId(vehicleId);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const handleAddTracker = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetFleet = selectedFleetUser?.fleetId || fleets[0]?.fleetId;
    if (!targetFleet) {
      onMessage('Select a fleet user first.', true);
      return;
    }

    setSaving(true);
    const token = getStoredToken();
    try {
      const payload: Record<string, string> = {
        registrationNumber: regNo,
        vehicleLabel,
        driverName,
        targetFleetId: targetFleet,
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
        onMessage(json.error || 'Could not register tracker.', true);
        return;
      }

      onMessage(`Added tracker ${json.vehicle.registrationNumber} (Pair: ${json.vehicle.pairingCode}).`);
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

  const handleMoveTrackers = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedVehicleIds.length === 0 || !moveTargetFleetId) return;
    const token = getStoredToken();
    try {
      const res = await fetch(`${API_BASE}/v1/vehicles/move`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          vehicleIds: selectedVehicleIds,
          targetFleetId: moveTargetFleetId,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        onMessage(json.error || 'Unable to move tracker(s).', true);
        return;
      }
      setRowSelection({});
      setShowMove(false);
      onMessage(`Moved ${json.moved} tracker(s) successfully.`);
      await onRefresh();
    } catch {
      onMessage('Cannot reach backend server.', true);
    }
  };

  const handleToggleStatus = async (v: LicensedVehicle) => {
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
        onMessage(json.error || 'Update failed.', true);
        return;
      }
      onMessage(`${v.registrationNumber} marked ${nextStatus}.`);
      await onRefresh();
    } catch {
      onMessage('Unable to update tracker.', true);
    }
  };

  const handleRemoveSelected = async () => {
    if (selectedVehicleIds.length === 0) {
      onMessage('Select tracker checkbox(es) to remove.', true);
      return;
    }
    const token = getStoredToken();
    try {
      for (const vid of selectedVehicleIds) {
        await fetch(`${API_BASE}/v1/vehicles/${vid}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
      }
      setRowSelection({});
      onMessage(`Removed ${selectedVehicleIds.length} tracker(s).`);
      await onRefresh();
    } catch {
      onMessage('Unable to remove tracker(s).', true);
    }
  };

  const columns: ColumnDef<LicensedVehicle, unknown>[] = [
    {
      accessorKey: 'registrationNumber',
      header: 'Trackers',
      cell: ({ row }) => (
        <div>
          <div className="font-bold text-[#102c4a]">{row.original.registrationNumber}</div>
          <div className="text-[11px] text-slate-500">{row.original.vehicleLabel}</div>
        </div>
      ),
    },
    {
      accessorKey: 'pairingCode',
      header: 'Pairing Code',
      cell: ({ row }) => {
        const isCopied = copiedId === row.original.vehicleId;
        return (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleCopyCode(row.original.vehicleId, row.original.pairingCode);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-orange-50 hover:bg-orange-100 border border-orange-200 font-mono text-xs font-bold text-[#EA580C] cursor-pointer"
          >
            <KeyRound className="w-3 h-3" />
            <span>{row.original.pairingCode}</span>
            {isCopied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
          </button>
        );
      },
    },
    {
      accessorKey: 'driverName',
      header: 'Driver',
      cell: ({ row }) => (
        <span className="text-xs text-slate-700">{row.original.driverName}</span>
      ),
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleToggleStatus(row.original);
          }}
          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold cursor-pointer ${
            row.original.status === 'active'
              ? 'bg-emerald-100 text-emerald-800'
              : 'bg-slate-100 text-slate-500'
          }`}
        >
          {row.original.status === 'active' ? 'Active' : 'Inactive'}
        </button>
      ),
    },
    {
      accessorKey: 'createdAt',
      header: 'Last Update',
      cell: ({ row }) => (
        <span className="text-xs text-slate-500">{row.original.createdAt.slice(0, 10)}</span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {/* 3-Step Workflow Header Bar (matching Reference Image 3) */}
      <div className="bg-white border border-slate-200 rounded-2xl px-6 py-3.5 shadow-xs flex items-center justify-between gap-4 overflow-x-auto text-xs font-bold">
        <div className="flex items-center gap-2 text-[#1467e8] shrink-0">
          <span className="w-5 h-5 rounded-full bg-[#1467e8] text-white flex items-center justify-center text-[11px]">
            1
          </span>
          <span>1. SELECT THE USER</span>
        </div>
        <div className="h-px flex-1 bg-slate-200 min-w-[24px]" />
        <div
          className={`flex items-center gap-2 shrink-0 ${
            selectedFleetUser ? 'text-[#1467e8]' : 'text-slate-400'
          }`}
        >
          <span
            className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] ${
              selectedFleetUser ? 'bg-[#1467e8] text-white' : 'bg-slate-200 text-slate-500'
            }`}
          >
            2
          </span>
          <span>2. SELECT THE TRACKER</span>
        </div>
        <div className="h-px flex-1 bg-slate-200 min-w-[24px]" />
        <div
          className={`flex items-center gap-2 shrink-0 ${
            selectedVehicleIds.length > 0 ? 'text-[#1467e8]' : 'text-slate-400'
          }`}
        >
          <span
            className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] ${
              selectedVehicleIds.length > 0 ? 'bg-[#1467e8] text-white' : 'bg-slate-200 text-slate-500'
            }`}
          >
            3
          </span>
          <span>3. VIEW RECORDS</span>
        </div>
      </div>

      {/* 2-Pane Split Layout: Left Users List + Right Trackers Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Pane: Sub-Users Selector */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
            <h3 className="font-display font-bold text-sm text-[#102c4a]">Users</h3>
            <button
              type="button"
              onClick={() => {
                setSelectedUserId('all');
                setRowSelection({});
              }}
              className={`text-[11px] font-bold cursor-pointer ${
                selectedUserId === 'all' ? 'text-[#1467e8]' : 'text-slate-500 hover:text-[#102c4a]'
              }`}
            >
              Show All ({vehicles.length})
            </button>
          </div>

          <div className="p-3 border-b border-slate-200">
            <div className="flex items-center rounded-lg border border-slate-300 overflow-hidden bg-white focus-within:border-[#1467e8]">
              <input
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search user..."
                className="px-3 py-1.5 text-xs outline-none w-full"
              />
              <span className="px-2.5 py-1.5 bg-[#061a31] text-white">
                <Search className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>

          <div className="divide-y divide-slate-100 max-h-[460px] overflow-y-auto">
            {filteredUsers.map((u) => {
              const userTrackerCount = vehicles.filter((v) => v.fleetId === u.fleetId).length;
              const isSelected = selectedUserId === u.id;
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => {
                    setSelectedUserId(u.id);
                    setRowSelection({});
                  }}
                  className={`w-full text-left px-4 py-3 transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                    isSelected ? 'bg-blue-50 border-l-4 border-[#1467e8]' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs sm:text-sm text-[#102c4a] truncate">
                        {u.username} ({userTrackerCount})
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          u.status === 'active'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {u.status === 'active' ? 'Active' : 'Suspended'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 italic truncate mt-0.5">
                      {u.fleetName}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Pane: Scoped Trackers Table */}
        <div className="lg:col-span-8">
          <DataTable
            title={
              selectedFleetUser
                ? `Trackers — ${selectedFleetUser.fleetName} (${selectedFleetUser.license.usedVehicles}/${selectedFleetUser.license.maxVehicles})`
                : 'All Trackers'
            }
            data={scopedVehicles}
            columns={columns}
            getRowId={(v) => v.vehicleId}
            searchPlaceholder={`${t('SEARCH', 'Search')} plate, pairing code, driver...`}
            selectable
            rowSelection={rowSelection}
            onRowSelectionChange={setRowSelection}
            emptyText="No trackers in this user workspace yet."
            topActions={
              <>
                <button
                  type="button"
                  onClick={() => setShowAdd(true)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FF7A00] hover:bg-[#EA580C] text-white uppercase cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t('ADD', 'ADD')}</span>
                </button>
                <Link
                  href="/fleet"
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[#102c4a] uppercase"
                >
                  VIEW RECORDS
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    if (selectedVehicleIds.length === 0) {
                      onMessage('Select tracker checkbox(es) to move.', true);
                      return;
                    }
                    setMoveTargetFleetId(fleets.find((f) => f.id !== selectedUserId)?.fleetId || '');
                    setShowMove(true);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[#102c4a] uppercase cursor-pointer"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                  <span>MOVE</span>
                </button>
                <button
                  type="button"
                  onClick={handleRemoveSelected}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-rose-50 hover:text-rose-700 text-slate-700 uppercase cursor-pointer"
                >
                  {t('REMOVE', 'REMOVE')}
                </button>
              </>
            }
          />
        </div>
      </div>

      {/* Add Tracker Modal */}
      {showAdd && (
        <div
          style={{ zIndex: 9999 }}
          className="fixed inset-0 bg-slate-950/45 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleAddTracker}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-[#102c4a]">
                Add Vehicle Tracker
              </h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-sm">
              <div className="text-xs text-slate-500">
                Fleet:{' '}
                <strong className="text-[#102c4a]">
                  {selectedFleetUser?.fleetName || fleets[0]?.fleetName}
                </strong>
              </div>
              <input
                required
                value={regNo}
                onChange={(e) => setRegNo(e.target.value)}
                placeholder="Registration No. (e.g. UP-80-GY-2040)"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#1467e8]"
              />
              <input
                required
                value={vehicleLabel}
                onChange={(e) => setVehicleLabel(e.target.value)}
                placeholder="Vehicle Model (e.g. Tata Ace Gold)"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#1467e8]"
              />
              <input
                required
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
                placeholder="Driver Name"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#1467e8]"
              />
              <input
                value={driverPhone}
                onChange={(e) => setDriverPhone(e.target.value)}
                placeholder="Driver Phone (optional)"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#1467e8]"
              />
            </div>
            <div className="px-5 py-3 border-t border-slate-200 flex justify-end gap-2 bg-slate-50 text-xs font-bold">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="px-4 py-1.5 rounded-lg border border-slate-300 text-slate-600 cursor-pointer"
              >
                CANCEL
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-1.5 rounded-lg bg-[#FF7A00] text-white cursor-pointer"
              >
                {saving ? 'SAVING...' : 'SAVE'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Move Tracker Modal */}
      {showMove && (
        <div
          style={{ zIndex: 9999 }}
          className="fixed inset-0 bg-slate-950/45 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleMoveTrackers}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-[#102c4a]">
                Move {selectedVehicleIds.length} Tracker(s)
              </h3>
              <button
                type="button"
                onClick={() => setShowMove(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-sm">
              <label className="block text-xs font-semibold text-slate-600">
                Select Target User Fleet:
              </label>
              <select
                required
                value={moveTargetFleetId}
                onChange={(e) => setMoveTargetFleetId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
              >
                <option value="">Choose fleet...</option>
                {fleets
                  .filter((f) => f.role === 'fleet')
                  .map((f) => (
                    <option key={f.fleetId} value={f.fleetId}>
                      {f.fleetName} (@{f.username} · {f.license.usedVehicles}/{f.license.maxVehicles})
                    </option>
                  ))}
              </select>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 flex justify-end gap-2 bg-slate-50 text-xs font-bold">
              <button
                type="button"
                onClick={() => setShowMove(false)}
                className="px-4 py-1.5 rounded-lg border border-slate-300 text-slate-600 cursor-pointer"
              >
                CANCEL
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-[#1467e8] text-white cursor-pointer"
              >
                MOVE
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
