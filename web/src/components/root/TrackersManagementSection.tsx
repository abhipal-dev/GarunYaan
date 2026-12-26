'use client';
import { TrackerForm } from '../TrackerForm';
import { useModalFocus } from '../ui/Feedback';
import { TrackerDetails } from '../TrackerDetails';
import { confirmChange } from '@/components/ui/RecordDrawer';

import { PairPhone } from '@/components/PairPhone';
import { StatusFilters } from './StatusFilters';
import { Radio } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import type { RowSelectionState } from '@tanstack/react-table';
import { Plus, X, ArrowRightLeft, Shapes } from 'lucide-react';
import type { AuthUser, LicensedVehicle } from '@shared/types';
import { CommonTrackersTable } from '@/components/CommonTrackersTable';
import { ManagedIconGlyph } from '@/components/IconManagerSection';
import { useIconLibrary } from '@/lib/iconLibrary';
import { API_BASE, apiFetch } from '@/lib/session';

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
  const [iconFilter, setIconFilter] = useState<string>('all');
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

  // Bulk assign icon modal
  const { icons } = useIconLibrary();
  const trackerIcons = useMemo(() => icons.filter((i) => i.category === 'tracker'), [icons]);
  const [showBulkIcon, setShowBulkIcon] = useState(false);
  useModalFocus(showBulkIcon);
  const [bulkIconId, setBulkIconId] = useState('truck');

  React.useEffect(() => {
    if (!showMove) return;
    function close(e: KeyboardEvent) {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]') && !saving) {
        setShowMove(false);
      }
    }
    document.addEventListener('keydown', close);
    const handleBulkAssignIcon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVehicleIds.length || !bulkIconId) return;
    setSaving(true);
    try {
      for (const vid of selectedVehicleIds) {
        const res = await apiFetch(`${API_BASE}/v1/vehicles/${encodeURIComponent(vid)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ iconId: bulkIconId }),
        });
        if (!res.ok) throw new Error();
      }
      const count = selectedVehicleIds.length;
      setRowSelection({});
      setShowBulkIcon(false);
      onMessage(`Assigned icon to ${count} tracker(s).`);
      await onRefresh();
    } catch {
      onMessage('Unable to update icon for some selected trackers.', true);
    } finally {
      setSaving(false);
    }
  };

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

  const iconIds = useMemo(
    () => Array.from(new Set(scopedVehicles.map((v) => v.iconId || 'truck'))),
    [scopedVehicles]
  );

  const filteredVehicles = useMemo(() => {
    const base = groups[filter];
    if (iconFilter === 'all') return base;
    return base.filter((v) => (v.iconId || 'truck') === iconFilter);
  }, [groups, filter, iconFilter]);

  const handleBulkAssignIcon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVehicleIds.length || !bulkIconId) return;
    setSaving(true);
    try {
      for (const vid of selectedVehicleIds) {
        const res = await apiFetch(`${API_BASE}/v1/vehicles/${encodeURIComponent(vid)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ iconId: bulkIconId }),
        });
        if (!res.ok) throw new Error();
      }
      const count = selectedVehicleIds.length;
      setRowSelection({});
      setShowBulkIcon(false);
      onMessage(`Assigned icon to ${count} tracker(s).`);
      await onRefresh();
    } catch {
      onMessage('Unable to update icon for some selected trackers.', true);
    } finally {
      setSaving(false);
    }
  };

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
      <CommonTrackersTable
        initialPageSize={25}
        preferenceKey="gy.registry.admin"
        title={selectedFleetUser?.fleetName || 'Tracker registry'}
        vehicles={filteredVehicles}
        filters={
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter tracker status"
              className="table-tool"
              value={filter}
              onChange={(e) => {
                setFilter(Number(e.target.value));
                setRowSelection({});
              }}
            >
              <option value={0}>All statuses ({groups[0].length})</option>
              <option value={1}>Paired ({groups[1].length})</option>
              <option value={2}>Needs pairing ({groups[2].length})</option>
              <option value={3}>Inactive ({groups[3].length})</option>
            </select>
            <select
              aria-label="Filter by fleet"
              className="table-tool"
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
            </select>
            {iconIds.length > 1 && (
              <select
                aria-label="Filter tracker icon type"
                className="table-tool"
                value={iconFilter}
                onChange={(e) => {
                  setIconFilter(e.target.value);
                  setRowSelection({});
                }}
              >
                <option value="all">All icon types</option>
                {iconIds.map((id) => (
                  <option key={id} value={id}>
                    {id}
                  </option>
                ))}
              </select>
            )}
            {(filter > 0 || selectedUserId !== 'all' || iconFilter !== 'all') && (
              <button
                type="button"
                className="ink"
                onClick={() => {
                  setFilter(0);
                  setSelectedUserId('all');
                  setIconFilter('all');
                  setRowSelection({});
                }}
              >
                Reset filters
              </button>
            )}
          </div>
        }
        onRefresh={onRefresh}
        onRowClick={(v) => setDetails(v)}
        onToggleStatus={handleToggleStatus}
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
                  onClick={() => {
                    setBulkIconId(trackerIcons[0]?.id || 'truck');
                    setShowBulkIcon(true);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-line bg-surface hover:bg-elevated text-ink uppercase cursor-pointer"
                >
                  <Shapes className="w-3.5 h-3.5" />
                  <span>Assign Icon</span>
                </button>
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
      {showBulkIcon && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleBulkAssignIcon}
            className="bg-surface border border-line rounded-2xl w-full max-w-md p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-ink">
                Assign Icon to {selectedVehicleIds.length} Tracker(s)
              </h3>
              <button
                type="button"
                disabled={saving}
                onClick={() => setShowBulkIcon(false)}
                className="p-1 rounded-lg text-subtle hover:text-ink cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2 max-h-64 overflow-y-auto p-0.5">
              {trackerIcons.map((item) => {
                const active = bulkIconId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setBulkIconId(item.id)}
                    className={`flex flex-col items-center gap-1.5 p-2.5 rounded-xl border text-xs font-medium cursor-pointer ${
                      active
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-line text-subtle hover:text-ink'
                    }`}
                  >
                    <ManagedIconGlyph icon={item} size={22} />
                    <span className="truncate w-full text-center">{item.name}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={saving}
                onClick={() => setShowBulkIcon(false)}
                className="px-4 py-2 rounded-xl border border-line text-xs font-semibold text-ink cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Assigning...' : 'Apply Icon'}
              </button>
            </div>
          </form>
        </div>
      )}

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
