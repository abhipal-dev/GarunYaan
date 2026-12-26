import { useState, useEffect, type FormEvent } from 'react';
import { RadioTower, X } from 'lucide-react';
import type { AuthUser, LicensedVehicle } from '@shared/types';
import { useModalFocus } from './ui/Feedback';
import { apiFetch, API_BASE } from '@/lib/session';
import { useIconLibrary } from '@/lib/iconLibrary';
import { ManagedIconGlyph } from './IconManagerSection';

export function TrackerForm({
  tracker,
  fleets,
  initialFleet,
  close,
  refresh,
}: {
  tracker?: LicensedVehicle;
  fleets?: AuthUser[];
  initialFleet?: string;
  close: () => void;
  refresh: () => Promise<void>;
}) {
  useModalFocus(true);
  const [fleet, setFleet] = useState(initialFleet || (fleets?.length === 1 ? fleets[0].fleetId : ''));
  const owner = fleets?.find((f) => f.fleetId === fleet);
  const remaining = owner ? owner.license.maxVehicles - owner.license.usedVehicles : null;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const { icons } = useIconLibrary();
  const trackerIcons = icons.filter((i) => i.category === 'tracker');
  const [iconId, setIconId] = useState(tracker?.iconId || 'truck');
  useEffect(() => {
    function esc(e: KeyboardEvent) {
      if (e.key === 'Escape' && !busy) close();
    }
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [busy, close]);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const vehicleLabel = String(values.get('label') || '').trim();
    const registrationNumber = String(values.get('name') || '').trim();
    if (!vehicleLabel || (!tracker && !registrationNumber))
      return setError('Enter a tracker name and a device label.');
    setBusy(true);
    setError('');
    try {
      const response = await apiFetch(
        API_BASE + '/v1/vehicles' + (tracker ? '/' + encodeURIComponent(tracker.vehicleId) : ''),
        {
          method: tracker ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(
            tracker
              ? { vehicleLabel, driverName: String(values.get('contact') || '').trim(), iconId }
              : {
                  registrationNumber,
                  vehicleLabel,
                  iconId,
                  targetFleetId: fleets ? fleet : undefined,
                }
          ),
        }
      );
      if (!response.ok) {
        setError((await response.json()).error || 'Unable to save tracker.');
        return;
      }
      close();
      await refresh();
    } catch {
      setError('Could not reach the tracking service. Please retry.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="form-overlay" role="dialog" aria-modal="true" aria-labelledby="tracker-form-title">
      <form onSubmit={save} className="tracker-form">
        <header>
          <RadioTower size={22} />
          <h2 id="tracker-form-title">{tracker ? 'Edit tracker' : 'Add tracker'}</h2>
          <button type="button" disabled={busy} aria-label="Close" onClick={close}>
            <X size={19} />
          </button>
        </header>
        <div className="wizard-body">
          <label>
            Tracker name
            <input
              name="name"
              defaultValue={tracker?.registrationNumber}
              readOnly={!!tracker}
              required
              placeholder="GY-2040"
            />
          </label>
          <label>
            Device label
            <input
              name="label"
              defaultValue={tracker?.vehicleLabel}
              required
              placeholder="Field phone"
            />
          </label>
          {tracker && (
            <label>
              Contact name
              <input name="contact" defaultValue={tracker.driverName} />
            </label>
          )}
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-ink block">Tracker icon</span>
            <div className="grid grid-cols-4 gap-2">
              {trackerIcons.map((item) => {
                const selected = iconId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setIconId(item.id)}
                    title={item.name}
                    className={`flex flex-col items-center gap-1 p-2 rounded-xl border text-[11px] font-medium transition-colors cursor-pointer ${
                      selected
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-line text-subtle hover:text-ink'
                    }`}
                  >
                    <ManagedIconGlyph icon={item} size={18} />
                    <span className="truncate w-full text-center">{item.name.split(' ')[0]}</span>
                  </button>
                );
              })}
            </div>
          </div>
          {!tracker && fleets && (
            <>
              {fleets.length > 6 && (
                <input
                  aria-label="Search fleets"
                  placeholder="Search fleets"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setFleet('');
                  }}
                />
              )}
              <label>
                Assign to fleet
                <select required value={fleet} onChange={(e) => setFleet(e.target.value)}>
                  <option value="">Choose a fleet</option>
                  {fleets
                    .filter((f) =>
                      (f.fleetName + ' ' + f.username).toLowerCase().includes(search.toLowerCase())
                    )
                    .map((f) => (
                      <option key={f.id} value={f.fleetId}>
                        {f.fleetName} · @{f.username}
                      </option>
                    ))}
                </select>
              </label>
              {remaining !== null && <p>{Math.max(0, remaining)} tracker licenses available</p>}
            </>
          )}
          <p className="pair-note">
            {tracker
              ? tracker.paired
                ? 'Phone paired'
                : 'No phone paired'
              : 'After saving, choose Pair phone in the registry and enter the code in Beacon within five minutes.'}
          </p>
          {error && <p role="alert">{error}</p>}
        </div>
        <footer>
          <button type="button" disabled={busy} onClick={close}>
            Cancel
          </button>
          <button
            className="primary"
            disabled={busy || (!tracker && remaining !== null && remaining <= 0)}
          >
            {busy ? 'Saving…' : tracker ? 'Save changes' : 'Add tracker'}
          </button>
        </footer>
      </form>
    </div>
  );
}
