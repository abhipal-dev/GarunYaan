'use client';
import { TrackerForm } from '../TrackerForm';
import { useModalFocus } from '../ui/Feedback';
import { TrackerDetails } from '../TrackerDetails';
import { confirmChange } from '@/components/ui/RecordDrawer';

import { PairPhone } from '@/components/PairPhone';
import { StatusFilters } from './StatusFilters';
import { Radio, Smartphone, Unplug, PauseCircle } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import type { ColumnDef, RowSelectionState } from '@tanstack/react-table';
import { Plus, X, ArrowRightLeft } from 'lucide-react';
import type { AuthUser, LicensedVehicle } from '@shared/types';
import { DataTable } from '@/components/ui/DataTable';
import { apiFetch } from '@/lib/session';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

interface TrackersManagementSectionProps {
  initialAction?: string;
  fleets: AuthUser[];
  vehicles: LicensedVehicle[];
  onRefresh: () => Promise<void>;
  onMessage: (notice: string, isError?: boolean) => void;
  t: (key: string, fallback: string) => string;
}

export function TrackersManagementSection({
  initialAction,
  fleets,
  vehicles,
  onRefresh,
  onMessage,
  t,
}: TrackersManagementSectionProps) {
  const [selectedUserId, setSelectedUserId] = useState<string>('all');
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  // Add tracker modal
  const [details, setDetails] = useState<LicensedVehicle | null>(null);
  const [filter, setFilter] = useState(
    initialAction === 'pending' ? 2 : initialAction === 'paired' ? 1 : 0
  );
  const [form, setForm] = useState<LicensedVehicle | 'new' | null>(
    initialAction === 'add' ? 'new' : null
  );
  const [saving, setSaving] = useState(false);

  // Move tracker modal
  const [showMove, setShowMove] = useState(false);
  useModalFocus(showMove);
  const [moveTargetFleetId, setMoveTargetFleetId] = useState('');

  React.useEffect(() => {
    if (!showMove) return;
    function close(e: KeyboardEvent) {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]') && !saving) {
        setShowMove(false);
      }
    }
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [showMove, saving]);
  const selectedFleetUser = fleets.find((u) => u.id === selectedUserId) || null;

  const scopedVehicles = useMemo(() => {
    if (!selectedFleetUser || selectedUserId === 'all') return vehicles;
    return vehicles.filter((v) => v.fleetId === selectedFleetUser.fleetId);
  }, [vehicles, selectedFleetUser, selectedUserId]);

  const selectedVehicleIds = useMemo(
    () => Object.keys(rowSelection).filter((id) => rowSelection[id]),
    [rowSelection]
  );

  const destination = fleets.find((f) => f.fleetId === moveTargetFleetId);
  const available = destination
    ? Math.max(0, destination.license.maxVehicles - destination.license.usedVehicles)
    : 0;
  const moving = vehicles.filter(
    (v) => selectedVehicleIds.includes(v.vehicleId) && v.fleetId !== moveTargetFleetId
  );
  const handleMoveTrackers = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!moving.length || !destination || available < moving.length) return;
    if (
      !(await confirmChange(
        'Move ' +
          moving.length +
          ' tracker(s) to ' +
          destination.fleetName +
          '? This clears their stored routes.'
      ))
    )
      return;
    try {
      const res = await apiFetch(`${API_BASE}/v1/vehicles/move`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          vehicleIds: moving.map((v) => v.vehicleId),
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
    if (v.status === 'active' && !(await confirmChange('Deactivate ' + v.registrationNumber + '?')))
      return;
    setRowSelection({});
    const nextStatus = v.status === 'active' ? 'inactive' : 'active';
    try {
      const res = await apiFetch(`${API_BASE}/v1/vehicles/${v.vehicleId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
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
    if (
      !(await confirmChange(
        'Remove ' + selectedVehicleIds.length + ' tracker(s) and their stored routes?'
      ))
    )
      return;
    try {
      for (const vid of selectedVehicleIds) {
        const result = await apiFetch(`${API_BASE}/v1/vehicles/${vid}`, {
          method: 'DELETE',
        });
        if (!result.ok) throw new Error();
      }
      setRowSelection({});
      onMessage(`Removed ${selectedVehicleIds.length} tracker(s).`);
      await onRefresh();
    } catch {
      setRowSelection({});
      onMessage('Some trackers could not be removed. Check the updated list.', true);
      await onRefresh();
    }
  };

  const groups = useMemo(
    () => [
      scopedVehicles,
      scopedVehicles.filter((v) => v.status === 'active' && v.paired),
      scopedVehicles.filter((v) => v.status === 'active' && !v.paired),
      scopedVehicles.filter((v) => v.status !== 'active'),
    ],
    [scopedVehicles]
  );

  const trackerColumns: ColumnDef<LicensedVehicle, unknown>[] = [
    {
      id: 'vehicle',
      accessorFn: (v) => [v.registrationNumber, v.vehicleLabel, v.vehicleId].join(' '),
      header: 'Trackers',
      cell: ({ row }) => (
        <button className="text-start" onClick={() => setDetails(row.original)}>
          <div className="flex items-center gap-2 font-bold text-ink">
            <Radio size={16} className="text-primary" />
            {row.original.registrationNumber}
          </div>
          <div className="text-xs text-subtle">{row.original.vehicleLabel}</div>
          <div className="text-xs text-subtle">{row.original.vehicleId}</div>
        </button>
      ),
    },
    {
      accessorKey: 'fleetName',
      header: 'Fleet',
    },
    {
      id: 'driver',
      header: 'Contact',
      accessorFn: (v) => [v.driverName, v.driverPhone].join(' '),
      cell: ({ row }) => (
        <div>
          {row.original.driverName || 'Unassigned'}
          <div className="text-xs text-subtle">{row.original.driverPhone}</div>
        </div>
      ),
    },
    {
      id: 'pair',
      header: 'Beacon',
      cell: ({ row }) => (
        <PairPhone
          onChange={onRefresh}
          key={row.original.vehicleId}
          id={row.original.vehicleId}
          paired={row.original.paired}
        />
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
          className={`px-2.5 py-0.5 rounded-full text-xs font-bold cursor-pointer ${
            row.original.status === 'active'
              ? 'bg-emerald-100 text-emerald-800'
              : 'bg-elevated text-subtle'
          }`}
        >
          {row.original.status === 'active' ? 'Active' : 'Inactive'}
        </button>
      ),
    },
    {
      accessorKey: 'createdAt',
      header: 'Registered',
      cell: ({ row }) => (
        <span className="text-xs text-subtle">{row.original.createdAt.slice(0, 10)}</span>
      ),
    },
  ];

  return (
    <div className="management-page flex flex-col min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grow">
          <h1 className="record-heading">
            <Radio />
            Tracker management
          </h1>
          <p className="text-sm text-subtle mt-1">
            Register devices, manage pairing and assign trackers to fleets.
          </p>
        </div>
        <select
          aria-label="Filter by fleet"
          className="max-w-full border border-line bg-surface rounded-xl px-3 py-2 text-sm font-semibold"
          value={selectedUserId}
          onChange={(event) => {
            setSelectedUserId(event.target.value);
            setRowSelection({});
            setFilter(0);
          }}
        >
          <option value="all">All fleets ({fleets.length})</option>
          {fleets.map((f) => (
            <option key={f.id} value={f.id}>
              {f.fleetName} (@{f.username}) &middot; {f.license.usedVehicles}/{f.license.maxVehicles}
            </option>
          ))}
        </select>{' '}
        <button
          type="button"
          disabled={!fleets.length}
          onClick={() => setForm('new')}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary hover:brightness-95 text-on-primary uppercase cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add tracker</span>
        </button>
      </div>
      {details && (
        <TrackerDetails
          details={details}
          edit={() => setForm(details)}
          close={() => setDetails(null)}
          toggle={() => handleToggleStatus(details)}
        />
      )}
      <StatusFilters
        active={filter}
        onChange={(index) => {
          setFilter(index);
          setRowSelection({});
        }}
        items={[
          { label: 'All trackers', count: groups[0].length, icon: Radio, hint: 'Registered trackers' },
          { label: 'Paired', count: groups[1].length, icon: Smartphone, hint: 'Active with a phone' },
          {
            label: 'Needs pairing',
            count: groups[2].length,
            icon: Unplug,
            hint: 'Active without a phone',
          },
          { label: 'Inactive', count: groups[3].length, icon: PauseCircle, hint: 'Tracking disabled' },
        ]}
      />
      <DataTable
        initialPageSize={25}
        preferenceKey="gy.registry.admin"
        title={selectedFleetUser?.fleetName || 'Tracker registry'}
        data={groups[filter]}
        refresh={onRefresh}
        onRowClick={(v) => setDetails(v)}
        exportRow={(v) => ({
          Name: v.registrationNumber,
          Label: v.vehicleLabel,
          Tracker: v.vehicleId,
          Fleet: v.fleetName,
          Contact: v.driverName,
          Paired: v.paired ? 'Yes' : 'No',
          Status: v.status,
          Registered: v.createdAt.slice(0, 10),
        })}
        columns={trackerColumns}
        getRowId={(v) => v.vehicleId}
        searchPlaceholder={`${t('SEARCH', 'Search')} name, label, fleet or contact...`}
        selectable
        rowSelection={rowSelection}
        onRowSelectionChange={setRowSelection}
        emptyText={
          !fleets.length ? 'Create a fleet user before adding trackers.' : 'No trackers in this view.'
        }
        topActions={
          <>
            {selectedVehicleIds.length > 0 && (
              <>
                <button
                  type="button"
                  disabled={!selectedVehicleIds.length}
                  onClick={() => {
                    if (selectedVehicleIds.length === 0) {
                      onMessage('Select tracker checkbox(es) to move.', true);
                      return;
                    }
                    setMoveTargetFleetId('');
                    setShowMove(true);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-line bg-surface hover:bg-elevated text-ink uppercase cursor-pointer"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                  <span>Move</span>
                </button>
                <button
                  type="button"
                  disabled={!selectedVehicleIds.length}
                  onClick={handleRemoveSelected}
                  className="px-3 py-1.5 rounded-lg border border-line bg-surface hover:bg-rose-50 hover:text-rose-700 text-ink uppercase cursor-pointer"
                >
                  {t('REMOVE', 'Remove')}
                </button>
              </>
            )}{' '}
          </>
        }
      />

      {form && (
        <TrackerForm
          tracker={form === 'new' ? undefined : form}
          initialFleet={selectedFleetUser?.fleetId}
          fleets={fleets}
          close={() => setForm(null)}
          refresh={onRefresh}
        />
      )}
      {/* Move Tracker Modal */}
      {showMove && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={showMove ? 'Move trackers' : 'Add tracker'}
          style={{ zIndex: 9999 }}
          className="fixed inset-0 bg-slate-950/45 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleMoveTrackers}
            className="w-full max-w-md bg-surface rounded-2xl border border-line shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-line flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-ink">
                Move {selectedVehicleIds.length} Tracker(s)
              </h3>
              <button
                type="button"
                aria-label="Close move trackers"
                onClick={() => setShowMove(false)}
                className="text-subtle hover:text-subtle cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-sm">
              <label className="block text-xs font-semibold text-subtle">
                {moving.map((v) => v.registrationNumber).join(', ')}
                <span className="block my-2">Destination fleet · {available} free slots</span>
              </label>
              <select
                required
                aria-label="Destination fleet"
                value={moveTargetFleetId}
                onChange={(e) => setMoveTargetFleetId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-line bg-surface"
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
            <div className="px-5 py-3 border-t border-line flex justify-end gap-2 bg-canvas text-xs font-bold">
              <button
                type="button"
                onClick={() => setShowMove(false)}
                className="px-4 py-1.5 rounded-lg border border-line text-subtle cursor-pointer"
              >
                CANCEL
              </button>
              <button
                type="submit"
                disabled={!moving.length || available < moving.length}
                className="px-4 py-1.5 rounded-lg bg-primary text-on-primary cursor-pointer"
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
