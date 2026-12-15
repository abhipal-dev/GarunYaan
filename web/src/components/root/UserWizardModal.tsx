'use client';
import { PhotoPicker, LicenseHistory } from './AccountDetails';
import { descriptions, permissionLabel, permissionsCatalog } from '@/lib/permissionLabels';
import { useModalFocus } from '../ui/Feedback';

import React, { useEffect, useState } from 'react';
import { X, Check } from 'lucide-react';
import { PERMISSION_TEMPLATES, type PermissionKey } from '@shared/permissions';
import type { AuthUser, LicenseQuota } from '@shared/types';
import { CountryPhoneField } from '@/components/CountryPhoneField';
import { apiFetch } from '@/lib/session';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

interface UserWizardModalProps {
  t?: (key: string, fallback: string) => string;
  open: boolean;
  actorRole: AuthUser['role'];
  actorPermissions: PermissionKey[];
  actorLicense?: LicenseQuota;
  editingUser?: AuthUser | null;
  onClose: () => void;
  onSaved: (message: string) => Promise<void>;
  onError: (msg: string) => void;
}

const STEP_TITLES = ['Account', 'License & defaults', 'Permissions', 'Review'];

export function UserWizardModal({
  t,
  open,
  actorRole,
  actorPermissions,
  actorLicense,
  editingUser,
  onClose,
  onSaved,
  onError,
}: UserWizardModalProps) {
  useModalFocus(open);
  const [failure, setFailure] = useState('');
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);

  // Step 1: Account Details
  const [role, setRole] = useState<'admin' | 'fleet'>('fleet');
  const [avatar, setAvatar] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [fleetName, setFleetName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [country, setCountry] = useState('IN');
  const [phone, setPhone] = useState('');
  const [expiresAt, setExpiresAt] = useState('2027-12-31');
  const [status, setStatus] = useState<'active' | 'suspended'>('active');

  // Step 2: Map & Details
  const [mapRegion, setMapRegion] = useState('All India');
  const [speedUnit, setSpeedUnit] = useState<'kmh' | 'mph'>('kmh');

  // Step 3 & 4: Inherited Permissions
  const [permissions, setPermissions] = useState<PermissionKey[]>([]);
  const [permSearch, setPermSearch] = useState('');

  // Step 5: Licenses
  const [maxUsers, setMaxUsers] = useState(10);
  const [maxVehicles, setMaxVehicles] = useState(5);
  const [rateInr, setRateInr] = useState(149);
  const [periodicity, setPeriodicity] = useState<'Monthly' | 'Lifetime' | 'Yearly'>('Monthly');
  const [licenseNote, setLicenseNote] = useState('');

  const allowedSet = new Set(actorPermissions);

  useEffect(() => {
    if (!open) return;
    setFailure('');
    setAvatar(editingUser?.avatar ?? null);
    setStep(0);
    setPermSearch('');
    setLicenseNote('');
    setRateInr(149);
    setPeriodicity('Monthly');

    if (editingUser) {
      setRole(editingUser.role === 'admin' ? 'admin' : 'fleet');
      setFullName(editingUser.fullName);
      setFleetName(editingUser.fleetName);
      setUsername(editingUser.username);
      setPassword('');
      setCountry(editingUser.country || 'IN');
      setPhone(editingUser.phone || '');
      setExpiresAt(editingUser.expiresAt || '2027-12-31');
      setStatus(editingUser.status);
      setMapRegion(editingUser.mapRegion || 'All India');
      setSpeedUnit(editingUser.speedUnit || 'kmh');
      setPermissions(editingUser.permissions.filter((p) => allowedSet.has(p)));
      setMaxUsers(editingUser.license.maxUsers);
      setMaxVehicles(editingUser.license.maxVehicles);
    } else {
      const defaultCargo =
        PERMISSION_TEMPLATES.find((t) => t.id === 'cargo_fleet')?.keys.filter((k) =>
          allowedSet.has(k)
        ) || [];
      setRole('fleet');
      setFullName('');
      setFleetName('');
      setUsername('');
      setPassword('');
      setCountry('IN');
      setPhone('');
      setExpiresAt('2027-12-31');
      setStatus('active');
      setMapRegion('All India');
      setSpeedUnit('kmh');
      setPermissions(defaultCargo);
      setMaxUsers(10);
      setMaxVehicles(5);
    }
  }, [open, editingUser]);

  useEffect(() => {
    if (!open) return;
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape' && !saving) onClose();
    }
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [open, onClose, saving]);
  useEffect(() => {
    if (open)
      document
        .querySelector('[aria-current=step]')
        ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [open, step]);
  if (!open) return null;

  const togglePermission = (key: PermissionKey) => {
    if (!allowedSet.has(key)) return;
    setPermissions((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const applyTemplate = (templateId: string) => {
    const found = PERMISSION_TEMPLATES.find((t) => t.id === templateId);
    if (!found) return;
    setPermissions(found.keys.filter((k) => allowedSet.has(k)));
  };

  const handleSave = async () => {
    if (
      !username.trim() ||
      !fullName.trim() ||
      !fleetName.trim() ||
      (!editingUser && !password.trim())
    ) {
      setStep(0);
      setFailure('Check username, owner name and company. New accounts also require a password.');
      return;
    }
    setFailure('');
    setSaving(true);

    try {
      const isEdit = Boolean(editingUser);
      const url = isEdit ? `${API_BASE}/v1/users/${editingUser!.id}` : `${API_BASE}/v1/users`;
      const method = isEdit ? 'PATCH' : 'POST';

      const payload: Record<string, unknown> = {
        role,
        fullName,
        avatar: avatar === (editingUser?.avatar ?? null) ? undefined : avatar,
        fleetName,
        username,
        country,
        phone,
        status,
        expiresAt,
        mapRegion,
        speedUnit,
        permissions,
        maxUsers: role === 'admin' ? maxUsers : 0,
        maxVehicles,
        rateInr,
        periodicity,
        licenseNote,
      };
      if (password.trim()) payload.password = password.trim();

      const res = await apiFetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setFailure(json.error || 'Could not save user account.');
        return;
      }

      await onSaved(
        isEdit
          ? `Updated @${json.user.username} (${json.user.permissions.length} permissions).`
          : `Created @${json.user.username} with ${json.user.license.maxVehicles} tracker licenses.`
      );
      onClose();
    } catch {
      setFailure('Could not connect. Please retry.');
    } finally {
      setSaving(false);
    }
  };

  const displayed = permissionsCatalog.filter((p) =>
    permissionLabel(p.key, t).toLowerCase().includes(permSearch.trim().toLowerCase())
  );
  function advance(next: number) {
    if (
      next > 0 &&
      (!username.trim() || !fullName.trim() || !fleetName.trim() || (!editingUser && !password.trim()))
    ) {
      setFailure('Enter a username, owner name, company and a password for new accounts.');
      setStep(0);
      return;
    }
    setFailure('');
    if (next > 1 && (maxVehicles < 1 || rateInr < 0 || (role === 'admin' && maxUsers < 0))) {
      setFailure('Check the license allocation and rate.');
      setStep(1);
      return;
    }
    setStep(next);
  }

  const poolUsedPct = actorLicense
    ? Math.min(
        100,
        Math.round((actorLicense.usedVehicles / Math.max(1, actorLicense.maxVehicles)) * 100)
      )
    : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={editingUser ? 'Edit account' : 'Add user'}
      style={{ zIndex: 9999 }}
      className="fixed inset-0 bg-slate-950/45 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="account-wizard w-full max-w-4xl min-w-0 bg-surface rounded-2xl border border-line shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="wizard-title">
          <h2>{editingUser ? 'Edit user' : 'Create user'}</h2>
          <p>
            Step {step + 1} of 4 · {STEP_TITLES[step]}
          </p>
        </div>
        <div className="px-4 sm:px-6 py-4 border-b border-line bg-canvas/70 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 sm:gap-4 overflow-x-auto min-w-0">
            {STEP_TITLES.map((title, idx) => {
              const active = idx === step;
              const completed = idx < step;
              return (
                <button
                  key={title}
                  type="button"
                  onClick={() => advance(idx)}
                  aria-current={active ? 'step' : undefined}
                  className="inline-flex items-center gap-2 shrink-0 cursor-pointer"
                >
                  <span
                    className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center ${
                      active
                        ? 'bg-primary text-on-primary'
                        : completed
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 text-subtle'
                    }`}
                  >
                    {completed ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                  </span>
                  <span
                    className={`text-xs font-semibold whitespace-nowrap ${
                      active ? 'text-ink' : 'text-subtle'
                    }`}
                  >
                    {title}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-label="Close account form"
            onClick={onClose}
            className="p-1 rounded-lg text-subtle hover:text-subtle cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Body */}
        <div key={step} className="wizard-body p-4 sm:p-6 overflow-y-auto flex-1 space-y-5">
          {/* STEP 1: ACCOUNT TYPE */}
          {step === 0 && (
            <div className="space-y-4">
              <h3 className="font-display text-xl font-bold text-ink">Account Details</h3>
              <PhotoPicker name={fullName || username} photo={avatar} change={setAvatar} />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                {actorRole === 'root' && !editingUser && (
                  <div className="sm:col-span-2 flex flex-col items-start sm:flex-row sm:flex-wrap sm:items-center gap-3 p-3 rounded-xl bg-canvas border border-line">
                    <span className="text-xs font-bold text-subtle">Account type</span>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input type="radio" checked={role === 'admin'} onChange={() => setRole('admin')} />
                      <span>Administrator</span>
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input type="radio" checked={role === 'fleet'} onChange={() => setRole('fleet')} />
                      <span>Fleet account</span>
                    </label>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="account-username"
                    className="block text-xs font-semibold text-subtle mb-1"
                  >
                    Username *
                  </label>
                  <input
                    required
                    disabled={Boolean(editingUser)}
                    id="account-username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. delhi_cargo"
                    className="w-full px-3 py-2 rounded-lg border border-line disabled:bg-elevated outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label
                    htmlFor="account-password"
                    className="block text-xs font-semibold text-subtle mb-1"
                  >
                    {editingUser ? 'New Password (optional)' : 'Password *'}
                  </label>
                  <input
                    type="password"
                    id="account-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={editingUser ? 'Leave blank to keep existing' : 'Minimum 6 characters'}
                    className="w-full px-3 py-2 rounded-lg border border-line outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label
                    htmlFor="account-fullName"
                    className="block text-xs font-semibold text-subtle mb-1"
                  >
                    Owner Full Name *
                  </label>
                  <input
                    required
                    id="account-fullName"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Rajesh Verma"
                    className="w-full px-3 py-2 rounded-lg border border-line outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label
                    htmlFor="account-fleetName"
                    className="block text-xs font-semibold text-subtle mb-1"
                  >
                    Company / Fleet Name *
                  </label>
                  <input
                    required
                    id="account-fleetName"
                    value={fleetName}
                    onChange={(e) => setFleetName(e.target.value)}
                    placeholder="e.g. Yamuna Freight Ltd"
                    className="w-full px-3 py-2 rounded-lg border border-line outline-none focus:border-primary"
                  />
                </div>

                <div className="sm:col-span-2">
                  <CountryPhoneField
                    country={country}
                    onCountryChange={setCountry}
                    phone={phone}
                    onPhoneChange={setPhone}
                  />
                </div>

                <div>
                  <label
                    htmlFor="account-expiresAt"
                    className="block text-xs font-semibold text-subtle mb-1"
                  >
                    Account Expiry
                  </label>
                  <input
                    type="date"
                    id="account-expiresAt"
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-line outline-none focus:border-primary"
                  />
                </div>

                <fieldset>
                  <legend className="block text-xs font-semibold text-subtle mb-1">Status</legend>
                  <div className="account-status">
                    {(['active', 'suspended'] as const).map((option) => (
                      <button
                        key={option}
                        type="button"
                        aria-pressed={status === option}
                        onClick={() => setStatus(option)}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </fieldset>
              </div>
            </div>
          )}

          {/* STEP 2: MAP & DETAILS */}
          {step === 1 && (
            <div className="space-y-4">
              <h3 className="font-display text-xl font-bold text-ink">Map &amp; Unit Defaults</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <label
                    htmlFor="account-mapRegion"
                    className="block text-xs font-semibold text-subtle mb-1"
                  >
                    Default Map Region
                  </label>
                  <select
                    id="account-mapRegion"
                    value={mapRegion}
                    onChange={(e) => setMapRegion(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-line bg-surface outline-none focus:border-primary"
                  >
                    <option value="All India">All India</option>
                    <option value="Agra & NCR">Agra &amp; NCR</option>
                    <option value="Delhi NCR">Delhi NCR</option>
                    <option value="Mumbai">Mumbai</option>
                    <option value="Bengaluru">Bengaluru</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="account-speedUnit"
                    className="block text-xs font-semibold text-subtle mb-1"
                  >
                    Speed &amp; Distance Unit
                  </label>
                  <select
                    id="account-speedUnit"
                    value={speedUnit}
                    onChange={(e) => setSpeedUnit(e.target.value as 'kmh' | 'mph')}
                    className="w-full px-3 py-2 rounded-lg border border-line bg-surface outline-none focus:border-primary"
                  >
                    <option value="kmh">Kilometers per hour (km/h)</option>
                    <option value="mph">Miles per hour (mph)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: FEATURES (INHERITED PERMISSIONS ONLY) */}

          {step === 2 && (
            <div className="permissions-panel">
              <div className="flex flex-wrap justify-between gap-3 items-center">
                <h3>Permissions · {permissions.length} selected</h3>
                <select
                  aria-label="Permission template"
                  value=""
                  onChange={(e) => applyTemplate(e.target.value)}
                >
                  <option value="">Apply a template</option>
                  {PERMISSION_TEMPLATES.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-4 mt-4">
                <input
                  type="search"
                  className="grow"
                  aria-label="Search permissions"
                  placeholder="Search permissions"
                  value={permSearch}
                  onChange={(e) => setPermSearch(e.target.value)}
                />
                <button
                  className="text-primary"
                  onClick={() =>
                    setPermissions(
                      permissionsCatalog.filter((p) => allowedSet.has(p.key)).map((p) => p.key)
                    )
                  }
                >
                  Select all allowed
                </button>
                <button onClick={() => setPermissions([])}>Clear all</button>
              </div>
              {!displayed.length && <p>No permissions match this search.</p>}
              {(['feature', 'report'] as const).map((group) => {
                const options = displayed.filter((p) => p.group === group);
                return options.length ? (
                  <fieldset key={group}>
                    <legend>{group === 'feature' ? 'Features' : 'Reports'}</legend>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {options.map(({ key }) => (
                        <label key={key}>
                          <input
                            type="checkbox"
                            disabled={!allowedSet.has(key)}
                            checked={permissions.includes(key)}
                            onChange={() => togglePermission(key)}
                          />
                          <span>
                            {permissionLabel(key, t)}
                            <small>
                              {allowedSet.has(key) ? descriptions[key] : 'Outside your access level'}
                            </small>
                          </span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                ) : null;
              })}
            </div>
          )}
          {step === 1 && (
            <div className="space-y-5">
              <h3 className="font-display text-xl font-bold text-ink">Licenses</h3>

              {actorLicense && actorRole === 'admin' && (
                <div className="p-4 rounded-xl bg-canvas border border-line space-y-2">
                  <div className="flex justify-between text-xs font-bold text-ink">
                    <span>Your Admin Pool (Issued / Available)</span>
                    <span>
                      {actorLicense.usedVehicles} / {actorLicense.maxVehicles}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full"
                      style={{ width: `${poolUsedPct}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
                {role === 'admin' && (
                  <div>
                    <label
                      htmlFor="account-maxUsers"
                      className="block text-xs font-semibold text-subtle mb-1"
                    >
                      Max Users Allowed
                    </label>
                    <input
                      type="number"
                      min={1}
                      id="account-maxUsers"
                      value={maxUsers}
                      onChange={(e) => setMaxUsers(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-line"
                    />
                  </div>
                )}
                <div>
                  <label
                    htmlFor="account-maxVehicles"
                    className="block text-xs font-semibold text-subtle mb-1"
                  >
                    Tracker licenses
                  </label>
                  <input
                    type="number"
                    min={1}
                    id="account-maxVehicles"
                    value={maxVehicles}
                    onChange={(e) => setMaxVehicles(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-line"
                  />
                </div>
                <div>
                  <label
                    htmlFor="account-rateInr"
                    className="block text-xs font-semibold text-subtle mb-1"
                  >
                    Rate (INR ₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    id="account-rateInr"
                    value={rateInr}
                    onChange={(e) => setRateInr(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-line"
                  />
                </div>
                <div>
                  <label
                    htmlFor="account-periodicity"
                    className="block text-xs font-semibold text-subtle mb-1"
                  >
                    Periodicity
                  </label>
                  <select
                    id="account-periodicity"
                    value={periodicity}
                    onChange={(e) => setPeriodicity(e.target.value as 'Monthly' | 'Lifetime' | 'Yearly')}
                    className="w-full px-3 py-2 rounded-lg border border-line bg-surface"
                  >
                    <option value="Monthly">Monthly</option>
                    <option value="Yearly">Yearly</option>
                    <option value="Lifetime">Lifetime</option>
                  </select>
                </div>
                <div className="sm:col-span-2 lg:col-span-4">
                  <input
                    aria-label="License note"
                    value={licenseNote}
                    onChange={(e) => setLicenseNote(e.target.value)}
                    placeholder="License batch note (optional)"
                    className="w-full px-3 py-2 rounded-lg border border-line text-xs"
                  />
                </div>
              </div>

              {editingUser?.licenseHistory && editingUser.licenseHistory.length > 0 && (
                <LicenseHistory records={editingUser.licenseHistory} />
              )}
            </div>
          )}
          {step === 3 && (
            <div className="panel space-y-3 text-sm overflow-auto break-words">
              <h2>Review account</h2>
              <p>
                {fullName || 'Name required'} · {username ? '@' + username : 'Username required'} ·{' '}
                {fleetName || 'Company required'}
              </p>
              <p>
                Role · {role} / {status}
              </p>
              <p>
                {maxVehicles} tracker licenses · {permissions.length} permissions
              </p>
              <p>
                Expires {expiresAt || 'without a date'} · {mapRegion}
              </p>
              <div className="flex flex-wrap gap-2">
                {permissions.map((k) => (
                  <span className="chip" key={k}>
                    {permissionLabel(k, t)}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
        {failure && (
          <p className="px-6 py-2 text-sm text-rose-700" role="alert">
            {failure}
          </p>
        )}
        {/* Footer Buttons */}
        <div className="px-3 py-3.5 border-t border-line bg-canvas flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-line text-subtle hover:bg-surface cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="px-4 py-2 rounded-lg border border-line text-subtle disabled:opacity-40 cursor-pointer"
            >
              Back
            </button>
            {step < STEP_TITLES.length - 1 ? (
              <button
                type="button"
                onClick={() => advance(step + 1)}
                className="px-4 py-2 rounded-lg bg-primary text-on-primary cursor-pointer"
              >
                Next
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="px-4 py-2 rounded-lg bg-primary hover:brightness-95 text-on-primary cursor-pointer"
              >
                {saving ? 'Saving…' : 'Save'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
