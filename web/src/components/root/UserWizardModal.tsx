'use client';

import React, { useEffect, useState } from 'react';
import { X, Check, Search } from 'lucide-react';
import {
  FEATURE_PERMISSIONS,
  REPORT_PERMISSIONS,
  PERMISSION_TEMPLATES,
  type PermissionKey,
} from '@shared/permissions';
import type { AuthUser, LicenseQuota } from '@shared/types';
import { CountryPhoneField } from '@/components/CountryPhoneField';
import { getStoredToken } from '@/lib/session';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

interface UserWizardModalProps {
  open: boolean;
  actorRole: AuthUser['role'];
  actorPermissions: PermissionKey[];
  actorLicense?: LicenseQuota;
  editingUser?: AuthUser | null;
  onClose: () => void;
  onSaved: (message: string) => Promise<void>;
  onError: (msg: string) => void;
}

const STEP_TITLES = [
  'Account Type',
  'Map & Details',
  'Features',
  'Reports',
  'Licenses',
];

export function UserWizardModal({
  open,
  actorRole,
  actorPermissions,
  actorLicense,
  editingUser,
  onClose,
  onSaved,
  onError,
}: UserWizardModalProps) {
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);

  // Step 1: Account Details
  const [role, setRole] = useState<'admin' | 'fleet'>('fleet');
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
    setStep(0);
    setPermSearch('');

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

  if (!open) return null;

  const togglePermission = (key: PermissionKey) => {
    if (!allowedSet.has(key)) return;
    setPermissions((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const applyTemplate = (templateId: string) => {
    const found = PERMISSION_TEMPLATES.find((t) => t.id === templateId);
    if (!found) return;
    setPermissions(found.keys.filter((k) => allowedSet.has(k)));
  };

  const handleSave = async () => {
    setSaving(true);
    const token = getStoredToken();

    try {
      const isEdit = Boolean(editingUser);
      const url = isEdit ? `${API_BASE}/v1/users/${editingUser!.id}` : `${API_BASE}/v1/users`;
      const method = isEdit ? 'PATCH' : 'POST';

      const payload: Record<string, unknown> = {
        role,
        fullName,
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

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        onError(json.error || 'Could not save user account.');
        return;
      }

      await onSaved(
        isEdit
          ? `Updated @${json.user.username} (${json.user.permissions.length} permissions).`
          : `Created @${json.user.username} with ${json.user.license.maxVehicles} vehicle licenses.`
      );
      onClose();
    } catch {
      onError('Cannot reach backend server on port 4000.');
    } finally {
      setSaving(false);
    }
  };

  const visibleFeatures = FEATURE_PERMISSIONS.filter((p) =>
    p.label.toLowerCase().includes(permSearch.trim().toLowerCase())
  );

  const poolUsedPct = actorLicense
    ? Math.min(100, Math.round((actorLicense.usedVehicles / Math.max(1, actorLicense.maxVehicles)) * 100))
    : 0;

  return (
    <div
      style={{ zIndex: 9999 }}
      className="fixed inset-0 bg-slate-950/45 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="w-full max-w-4xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Top Stepper Header (matching Reference Images 5, 6, 7) */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 sm:gap-4 overflow-x-auto">
            {STEP_TITLES.map((title, idx) => {
              const active = idx === step;
              const completed = idx < step;
              return (
                <button
                  key={title}
                  type="button"
                  onClick={() => setStep(idx)}
                  className="inline-flex items-center gap-2 shrink-0 cursor-pointer"
                >
                  <span
                    className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center ${
                      active
                        ? 'bg-[#1467e8] text-white'
                        : completed
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {completed ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                  </span>
                  <span
                    className={`text-xs font-semibold whitespace-nowrap ${
                      active ? 'text-[#102c4a]' : 'text-slate-500'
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
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {/* STEP 1: ACCOUNT TYPE */}
          {step === 0 && (
            <div className="space-y-4">
              <h3 className="font-display text-xl font-bold text-[#102c4a]">Account Details</h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                {actorRole === 'root' && !editingUser && (
                  <div className="sm:col-span-2 flex items-center gap-4 p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-xs font-bold text-slate-600">Account Type:</span>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="radio"
                        checked={role === 'admin'}
                        onChange={() => setRole('admin')}
                      />
                      <span>Administration / Partner Account</span>
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="radio"
                        checked={role === 'fleet'}
                        onChange={() => setRole('fleet')}
                      />
                      <span>Customer Fleet Account</span>
                    </label>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Username *
                  </label>
                  <input
                    required
                    disabled={Boolean(editingUser)}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. delhi_cargo"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 disabled:bg-slate-100 outline-none focus:border-[#1467e8]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {editingUser ? 'New Password (optional)' : 'Password *'}
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={editingUser ? 'Leave blank to keep existing' : 'Minimum 6 characters'}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#1467e8]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Owner Full Name *
                  </label>
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Rajesh Verma"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#1467e8]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Company / Fleet Name *
                  </label>
                  <input
                    required
                    value={fleetName}
                    onChange={(e) => setFleetName(e.target.value)}
                    placeholder="e.g. Yamuna Freight Ltd"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#1467e8]"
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
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Account Expiry
                  </label>
                  <input
                    type="date"
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#1467e8]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as 'active' | 'suspended')}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white outline-none focus:border-[#1467e8]"
                  >
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: MAP & DETAILS */}
          {step === 1 && (
            <div className="space-y-4">
              <h3 className="font-display text-xl font-bold text-[#102c4a]">Map &amp; Unit Defaults</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Default Map Region
                  </label>
                  <select
                    value={mapRegion}
                    onChange={(e) => setMapRegion(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white outline-none focus:border-[#1467e8]"
                  >
                    <option value="All India">All India</option>
                    <option value="Agra & NCR">Agra &amp; NCR</option>
                    <option value="Delhi NCR">Delhi NCR</option>
                    <option value="Mumbai">Mumbai</option>
                    <option value="Bengaluru">Bengaluru</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Speed &amp; Distance Unit
                  </label>
                  <select
                    value={speedUnit}
                    onChange={(e) => setSpeedUnit(e.target.value as 'kmh' | 'mph')}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white outline-none focus:border-[#1467e8]"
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
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-xl font-bold text-[#102c4a]">Features</h3>
                  <p className="text-xs text-slate-500">
                    Only features held by your account can be granted to sub-users.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) applyTemplate(e.target.value);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-[#102c4a]"
                  >
                    <option value="">Quick Template...</option>
                    {PERMISSION_TEMPLATES.map((tpl) => (
                      <option key={tpl.id} value={tpl.id}>
                        {tpl.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      setPermissions((prev) => [
                        ...prev.filter((k) => !FEATURE_PERMISSIONS.some((f) => f.key === k)),
                        ...FEATURE_PERMISSIONS.map((f) => f.key).filter((k) => allowedSet.has(k)),
                      ])
                    }
                    className="px-2.5 py-1.5 text-[#1467e8] hover:underline cursor-pointer"
                  >
                    CHECK ALL
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPermissions((prev) =>
                        prev.filter((k) => !FEATURE_PERMISSIONS.some((f) => f.key === k))
                      )
                    }
                    className="px-2.5 py-1.5 text-slate-500 hover:underline cursor-pointer"
                  >
                    UNCHECK ALL
                  </button>
                </div>
              </div>

              <div className="flex items-center rounded-lg border border-slate-300 overflow-hidden bg-white max-w-xs">
                <span className="px-2.5 py-1.5 text-slate-400">
                  <Search className="w-3.5 h-3.5" />
                </span>
                <input
                  value={permSearch}
                  onChange={(e) => setPermSearch(e.target.value)}
                  placeholder="Search features..."
                  className="py-1.5 pr-3 text-xs outline-none w-full"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {visibleFeatures.map((feat) => {
                  const isAllowed = allowedSet.has(feat.key);
                  const checked = permissions.includes(feat.key);
                  return (
                    <label
                      key={feat.key}
                      className={`flex items-center justify-between gap-2 p-3 rounded-xl border text-xs font-semibold ${
                        isAllowed
                          ? 'border-slate-200 bg-white cursor-pointer hover:border-[#1467e8]'
                          : 'border-slate-100 bg-slate-50 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <span>{feat.label}</span>
                      <input
                        type="checkbox"
                        disabled={!isAllowed}
                        checked={checked}
                        onChange={() => togglePermission(feat.key)}
                        className="w-4 h-4 accent-[#1467e8]"
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 4: REPORTS (INHERITED PERMISSIONS ONLY) */}
          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-xl font-bold text-[#102c4a]">Report Access</h3>
                <p className="text-xs text-slate-500">
                  Choose which operational reports this account can generate.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {REPORT_PERMISSIONS.map((rep) => {
                  const isAllowed = allowedSet.has(rep.key);
                  const checked = permissions.includes(rep.key);
                  return (
                    <label
                      key={rep.key}
                      className={`flex items-center justify-between gap-2 p-3.5 rounded-xl border text-xs sm:text-sm font-semibold ${
                        isAllowed
                          ? 'border-slate-200 bg-white cursor-pointer hover:border-[#1467e8]'
                          : 'border-slate-100 bg-slate-50 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <span>{rep.label}</span>
                      <input
                        type="checkbox"
                        disabled={!isAllowed}
                        checked={checked}
                        onChange={() => togglePermission(rep.key)}
                        className="w-4 h-4 accent-[#1467e8]"
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 5: LICENSES & HISTORY (matching Image 7) */}
          {step === 4 && (
            <div className="space-y-5">
              <h3 className="font-display text-xl font-bold text-[#102c4a]">Licenses</h3>

              {actorLicense && actorRole === 'admin' && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex justify-between text-xs font-bold text-[#102c4a]">
                    <span>Your Admin Pool (Issued / Available)</span>
                    <span>
                      {actorLicense.usedVehicles} / {actorLicense.maxVehicles}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className="h-full bg-[#1467e8] rounded-full"
                      style={{ width: `${poolUsedPct}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
                {role === 'admin' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Max Users Allowed
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={maxUsers}
                      onChange={(e) => setMaxUsers(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Vehicle Licenses
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={maxVehicles}
                    onChange={(e) => setMaxVehicles(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Rate (INR ₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={rateInr}
                    onChange={(e) => setRateInr(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Periodicity
                  </label>
                  <select
                    value={periodicity}
                    onChange={(e) =>
                      setPeriodicity(e.target.value as 'Monthly' | 'Lifetime' | 'Yearly')
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="Monthly">Monthly</option>
                    <option value="Yearly">Yearly</option>
                    <option value="Lifetime">Lifetime</option>
                  </select>
                </div>
                <div className="sm:col-span-2 lg:col-span-4">
                  <input
                    value={licenseNote}
                    onChange={(e) => setLicenseNote(e.target.value)}
                    placeholder="License batch note (optional)"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
              </div>

              {editingUser?.licenseHistory && editingUser.licenseHistory.length > 0 && (
                <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                  <table className="w-full text-left">
                    <thead className="bg-[#e8effc] text-[#102c4a] font-bold">
                      <tr>
                        <th className="px-3 py-2">Issued Date</th>
                        <th className="px-3 py-2">Licenses</th>
                        <th className="px-3 py-2">Rate (INR)</th>
                        <th className="px-3 py-2">Type</th>
                        <th className="px-3 py-2">Note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {editingUser.licenseHistory.map((lic) => (
                        <tr key={lic.id}>
                          <td className="px-3 py-2">{lic.issuedDate}</td>
                          <td className="px-3 py-2 font-bold">{lic.licenses}</td>
                          <td className="px-3 py-2">₹{lic.rateInr}</td>
                          <td className="px-3 py-2">{lic.periodicity}</td>
                          <td className="px-3 py-2 text-slate-500">{lic.note || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Buttons */}
        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs font-bold">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 text-slate-600 hover:bg-white cursor-pointer"
            >
              CANCEL
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="px-4 py-2 rounded-lg bg-[#1467e8] hover:bg-blue-700 text-white cursor-pointer"
            >
              {saving ? 'SAVING...' : 'SAVE'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="px-4 py-2 rounded-lg border border-slate-300 text-slate-600 disabled:opacity-40 cursor-pointer"
            >
              BACK
            </button>
            {step < STEP_TITLES.length - 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(STEP_TITLES.length - 1, s + 1))}
                className="px-4 py-2 rounded-lg bg-[#061a31] text-white cursor-pointer"
              >
                NEXT
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="px-4 py-2 rounded-lg bg-[#FF7A00] hover:bg-[#EA580C] text-white cursor-pointer"
              >
                FINISH
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
