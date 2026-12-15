import { useEffect, useRef, useState } from 'react';
import type { LicenseGrantRecord, LicensedVehicle } from '@shared/types';
import { DataTable } from '../ui/DataTable';
import { KeyRound, Radio, Camera } from 'lucide-react';

export function Avatar({ name, photo }: { name: string; photo?: string | null }) {
  return photo ? (
    <img className="account-avatar" src={photo} alt="Account photo" />
  ) : (
    <span aria-hidden className="account-avatar">
      {name.trim().slice(0, 2).toUpperCase()}
    </span>
  );
}

export function PhotoPicker({
  name,
  photo,
  change,
}: {
  name: string;
  photo?: string | null;
  change: (value: string | null) => void;
}) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  async function select(file: File) {
    setError('');
    if (file.size > 5 * 1024 * 1024 || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Choose a JPEG, PNG or WebP up to 5 MB.');
      return;
    }
    setBusy(true);
    try {
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 112;
      const ctx = canvas.getContext('2d')!;
      const side = Math.min(bitmap.width, bitmap.height);
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, 112, 112);
      ctx.drawImage(
        bitmap,
        (bitmap.width - side) / 2,
        (bitmap.height - side) / 2,
        side,
        side,
        0,
        0,
        112,
        112
      );
      bitmap.close();
      const jpeg = canvas.toDataURL('image/jpeg', 0.72);
      if (jpeg.length > 16000) throw Error();
      if (active.current) change(jpeg);
    } catch {
      setError('Could not read this photo. Try another image.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Avatar name={name || '?'} photo={photo} />
      <label className="flex flex-col gap-1 text-sm">
        <span className="flex items-center gap-2">
          <Camera size={16} />
          Profile photo
        </span>
        <input
          type="file"
          disabled={busy}
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            const file = e.currentTarget.files?.[0];
            e.currentTarget.value = '';
            if (file) void select(file);
          }}
        />
      </label>
      {photo && (
        <button type="button" className="quiet" disabled={busy} onClick={() => change(null)}>
          Remove photo
        </button>
      )}
      {error && <span role="alert">{error}</span>}
    </div>
  );
}

export function LicenseHistory({ records }: { records: LicenseGrantRecord[] }) {
  return (
    <DataTable<LicenseGrantRecord>
      compact
      icon={KeyRound}
      className="related-table min-w-0"
      title="License history"
      data={records}
      getRowId={(r) => r.id}
      searchPlaceholder="Search licenses"
      emptyText="No matching licenses."
      columns={[
        { header: 'Issued', accessorKey: 'issuedDate' },
        { header: 'Licenses', accessorKey: 'licenses' },
        { header: 'Rate (INR)', accessorKey: 'rateInr' },
        { header: 'Type', accessorKey: 'periodicity' },
        {
          header: 'Note',
          accessorKey: 'note',
          cell: ({ row }) => (
            <span className="block max-w-xs break-words whitespace-normal">
              {row.original.note || '—'}
            </span>
          ),
        },
      ]}
    />
  );
}
export function AssignedTrackers({ records }: { records: LicensedVehicle[] }) {
  return (
    <DataTable<LicensedVehicle>
      compact
      icon={Radio}
      className="related-table min-w-0"
      title="Assigned trackers"
      data={records}
      getRowId={(r) => r.vehicleId}
      searchPlaceholder="Search trackers"
      emptyText="No matching trackers."
      columns={[
        {
          header: 'Tracker',
          accessorKey: 'registrationNumber',
          cell: ({ row }) => (
            <a
              className="text-primary font-semibold"
              href={'/fleet?vehicle=' + encodeURIComponent(row.original.vehicleId) + '#live'}
            >
              {row.original.registrationNumber}
            </a>
          ),
        },
        { header: 'Device label', accessorKey: 'vehicleLabel' },
        { header: 'Tracker ID', accessorKey: 'vehicleId' },
        { header: 'Fleet', accessorKey: 'fleetName' },
        { header: 'Status', accessorKey: 'status' },
        { header: 'Phone', accessorFn: (v) => (v.paired ? 'Paired' : 'Unpaired') },
      ]}
    />
  );
}
