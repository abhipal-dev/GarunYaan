'use client';
import { LoadingWorkspace } from '@/components/ui/Feedback';
import { confirmChange } from '@/components/ui/RecordDrawer';

import { FleetWorkspace } from '@/components/FleetWorkspace';
import { TrackerForm } from '@/components/TrackerForm';
import { PairPhone } from '@/components/PairPhone';
import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, AlertTriangle } from 'lucide-react';
import { TrackerDetails } from '@/components/TrackerDetails';
import { DataTable } from '@/components/ui/DataTable';
import { apiFetch, currentUser } from '@/lib/session';
import type { AuthUser, LicensedVehicle } from '@shared/types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export default function FleetPortalPage() {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [vehicles, setVehicles] = useState<LicensedVehicle[]>([]);
  const [licenseCap, setLicenseCap] = useState<{ usedVehicles: number; maxVehicles: number } | null>(
    null
  );
  const [details, setDetails] = useState<LicensedVehicle | null>(null);
  const [form, setForm] = useState<LicensedVehicle | 'new' | null>(null);
  const [err, setErr] = useState('');

  const loadVehicles = useCallback(async () => {
    const storedUser = await currentUser();
    if (
      storedUser &&
      ['root', 'admin'].includes(storedUser.role) &&
      !['#phone', '#preview'].includes(location.hash)
    ) {
      const destination = ['#users', '#trackers', '#overview', '#languages'].includes(location.hash)
        ? location.hash
        : '#home';
      location.replace('/' + storedUser.role + location.search + destination);
      return;
    }
    setUser(storedUser);
    setLoading(false);
    if (!storedUser) return;

    try {
      const res = await apiFetch(`${API_BASE}/v1/vehicles`, {});
      if (res.ok) {
        const json = await res.json();
        setVehicles(json.vehicles || []);
        setLicenseCap(json.ownerLicense || null);
      }
    } catch {
      setErr('Could not refresh registered trackers.');
    }
  }, []);

  useEffect(() => {
    loadVehicles();
  }, [loadVehicles]);

  const handleRemoveVehicle = async (vehicleId: string) => {
    if (!(await confirmChange('Remove this tracker and its stored route?'))) return;
    setErr('');
    try {
      const res = await apiFetch(`${API_BASE}/v1/vehicles/${vehicleId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        await loadVehicles();
      } else setErr('Could not remove tracker.');
    } catch {
      setErr('Unable to remove tracker.');
    }
  };

  if (loading) return <LoadingWorkspace />;
  const atLicenseCap =
    licenseCap !== null && user?.role === 'fleet' && licenseCap.usedVehicles >= licenseCap.maxVehicles;

  return (
    <FleetWorkspace user={user} vehicles={vehicles}>
      {err && !licenseCap && <p role="alert">{err}</p>}
      {user && licenseCap && (
        <section className="rounded-2xl bg-surface shadow-sm border border-line p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-xs font-bold uppercase tracking-wider text-subtle">
                  Trackers & phones
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    atLicenseCap
                      ? 'bg-rose-500/20 text-rose-800 border border-rose-500/30'
                      : 'bg-emerald-500/20 text-emerald-800 border border-emerald-500/30'
                  }`}
                >
                  {licenseCap.usedVehicles} / {licenseCap.maxVehicles} Trackers licensed
                </span>
              </div>
              <p className="text-xs text-subtle">
                {atLicenseCap
                  ? 'You have used all allotted tracker licenses. Contact your Admin or Root to expand capacity.'
                  : 'Choose Pair phone and enter the code in Beacon within five minutes.'}
              </p>
            </div>

            <button
              type="button"
              disabled={atLicenseCap}
              onClick={() => {
                setErr('');
                setForm('new');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:brightness-95 text-on-primary text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add tracker</span>
            </button>
          </div>

          {err && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{err}</span>
            </div>
          )}

          {form && (
            <TrackerForm
              tracker={form === 'new' ? undefined : form}
              close={() => setForm(null)}
              refresh={loadVehicles}
            />
          )}
          {details && (
            <TrackerDetails
              details={details}
              edit={() => setForm(details)}
              close={() => setDetails(null)}
            />
          )}
          <DataTable<LicensedVehicle>
            onRowClick={setDetails}
            title="Registered trackers"
            preferenceKey="gy.registry.table"
            searchPlaceholder="Search trackers"
            data={vehicles}
            getRowId={(v) => v.vehicleId}
            columns={[
              { header: 'Tracker', accessorKey: 'registrationNumber' },
              { header: 'Device label', accessorKey: 'vehicleLabel' },
              { header: 'Tracker ID', accessorKey: 'vehicleId' },
              {
                header: 'Phone pairing',
                accessorKey: 'paired',
                cell: ({ row: { original: v } }) => (
                  <PairPhone onChange={loadVehicles} id={v.vehicleId} paired={v.paired} />
                ),
              },
              {
                header: 'Actions',
                cell: ({ row: { original: v } }) => (
                  <>
                    <button className="text-primary me-3" onClick={() => setForm(v)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      aria-label={'Remove ' + v.registrationNumber}
                      title="Release tracker license"
                      onClick={() => handleRemoveVehicle(v.vehicleId)}
                      className="p-2 rounded-lg text-subtle hover:text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 size={16} />
                    </button>
                  </>
                ),
              },
            ]}
          />
        </section>
      )}
    </FleetWorkspace>
  );
}
