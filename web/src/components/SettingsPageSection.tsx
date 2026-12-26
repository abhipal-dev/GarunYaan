'use client';

import React, { useEffect, useState } from 'react';
import {
  User as UserIcon,
  Palette,
  Map as MapIcon,
  Ruler,
  Sliders,
  Globe,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  RotateCcw,
} from 'lucide-react';
import type { AuthUser } from '@shared/types';
import { accents, defaults, type Preferences } from '@/lib/preferences';
import { usePreferences } from '@/components/Preferences';
import { CountryPhoneField } from '@/components/CountryPhoneField';
import { API_BASE, apiFetch } from '@/lib/session';

type SettingsTab = 'account' | 'appearance' | 'map' | 'units' | 'workspace' | 'demo';

interface SettingsPageSectionProps {
  user: AuthUser;
  onUserUpdated?: (user: AuthUser) => void;
  onMessage?: (text: string, isError?: boolean) => void;
}

export function SettingsPageSection({
  user,
  onUserUpdated,
  onMessage,
}: SettingsPageSectionProps) {
  const { prefs, update, failed } = usePreferences();
  const [tab, setTab] = useState<SettingsTab>('account');

  // Account & Profile state
  const [fullName, setFullName] = useState(user.fullName);
  const [fleetName, setFleetName] = useState(user.fleetName);
  const [country, setCountry] = useState(user.country || 'IN');
  const [phone, setPhone] = useState(user.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Change Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [publicDemoEnabled, setPublicDemoEnabled] = useState<boolean | null>(null);
  const [savingDemoSetting, setSavingDemoSetting] = useState(false);

  const isAdminOrRoot = user.role === 'root' || user.role === 'admin';
  const isSharedDemoAccount = user.id === 'usr_fleet_demo';

  useEffect(() => {
    if (!isAdminOrRoot) return;
    let active = true;
    apiFetch(`${API_BASE}/v1/admin/settings`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && typeof json?.publicFleetDemoEnabled === 'boolean') {
          setPublicDemoEnabled(json.publicFleetDemoEnabled);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAdminOrRoot]);

  const handleTogglePublicDemo = async (next: boolean) => {
    setSavingDemoSetting(true);
    try {
      const res = await apiFetch(`${API_BASE}/v1/admin/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ publicFleetDemoEnabled: next }),
      });
      const json = await res.json();
      if (!res.ok) {
        onMessage?.(json.error || 'Could not update public demo setting.', true);
        return;
      }
      setPublicDemoEnabled(Boolean(json.publicFleetDemoEnabled));
      onMessage?.(
        json.publicFleetDemoEnabled
          ? 'Public Try Fleet Demo enabled on login page.'
          : 'Public Try Fleet Demo disabled.'
      );
    } catch {
      onMessage?.('Cannot reach backend server.', true);
    } finally {
      setSavingDemoSetting(false);
    }
  };

  const tabs: { id: SettingsTab; label: string; icon: React.ComponentType<{ size?: number }> }[] = [
    { id: 'account', label: 'Account & Profile', icon: UserIcon },
    { id: 'appearance', label: 'Appearance & UI', icon: Palette },
    { id: 'map', label: 'Map Settings', icon: MapIcon },
    { id: 'units', label: 'Units & Measurement', icon: Ruler },
    { id: 'workspace', label: 'Workspace & Defaults', icon: Sliders },
    ...(isAdminOrRoot ? [{ id: 'demo' as const, label: 'Public Demo', icon: Globe }] : []),
  ];

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await apiFetch(`${API_BASE}/v1/auth/me`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          fleetName: fleetName.trim(),
          country,
          phone: phone.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        onMessage?.(json.error || 'Could not update profile.', true);
        return;
      }
      onUserUpdated?.(json.user);
      window.dispatchEvent(new CustomEvent('gy-account', { detail: json.user.id }));
      onMessage?.('Profile details saved.');
    } catch {
      onMessage?.('Cannot reach backend server.', true);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      onMessage?.('New password and confirmation do not match.', true);
      return;
    }
    setSavingPassword(true);
    try {
      const res = await apiFetch(`${API_BASE}/v1/auth/change-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const json = await res.json();
      if (!res.ok) {
        onMessage?.(json.error || 'Could not update password.', true);
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onMessage?.('Password updated successfully.');
    } catch {
      onMessage?.('Cannot reach backend server.', true);
    } finally {
      setSavingPassword(false);
    }
  };

  function selectRow(key: keyof Preferences, label: string, choices: Record<string, string>) {
    return (
      <label className="flex flex-wrap items-center justify-between gap-3 py-3 border-b border-line last:border-b-0 text-sm">
        <span className="font-medium text-ink">{label}</span>
        <select
          aria-label={label}
          value={String(prefs[key])}
          onChange={(e) => update({ [key]: e.target.value })}
          className="px-3 py-2 rounded-xl border border-line bg-surface text-sm text-ink outline-none focus:border-primary min-w-[180px]"
        >
          {Object.entries(choices).map(([id, text]) => (
            <option key={id} value={id}>
              {text}
            </option>
          ))}
        </select>
      </label>
    );
  }

  function toggleRow(key: keyof Preferences, label: string, hint: string) {
    return (
      <label className="flex items-center justify-between gap-4 py-3 border-b border-line last:border-b-0 cursor-pointer">
        <div>
          <div className="text-sm font-medium text-ink">{label}</div>
          <div className="text-xs text-subtle">{hint}</div>
        </div>
        <input
          type="checkbox"
          checked={Boolean(prefs[key])}
          onChange={(e) => update({ [key]: e.target.checked })}
          className="size-4 accent-[var(--primary)] cursor-pointer"
        />
      </label>
    );
  }

  return (
    <section className="space-y-5">
      <div className="bg-surface border border-line rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-ink">Settings</h2>
          <p className="text-xs text-subtle">
            Manage your account profile, password, appearance, map behavior, and measurement units.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            update(defaults);
            onMessage?.('UI preferences reset to defaults.');
          }}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-line text-xs font-semibold text-ink hover:bg-muted/60 cursor-pointer"
        >
          <RotateCcw size={14} />
          Reset UI preferences
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-5 items-start">
        {/* Left Tab Navigation */}
        <nav
          aria-label="Settings sections"
          className="bg-surface border border-line rounded-2xl p-2 flex lg:flex-col gap-1 overflow-x-auto"
        >
          {tabs.map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary text-on-primary'
                    : 'text-subtle hover:text-ink hover:bg-muted/60'
                }`}
              >
                <Icon size={16} />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Tab Content Panel */}
        <div className="space-y-5">
          {tab === 'account' && (
            <>
              <form
                onSubmit={handleSaveProfile}
                className="bg-surface border border-line rounded-2xl p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-line">
                  <div>
                    <h3 className="text-base font-bold text-ink">Profile Information</h3>
                    <p className="text-xs text-subtle">
                      Signed in as <strong>@{user.username}</strong> · Role:{' '}
                      <span className="uppercase">{user.role}</span> · Status: {user.status}
                    </p>
                  </div>
                </div>

                {isSharedDemoAccount && (
                  <div className="rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-xs text-subtle">
                    Profile &amp; password updates are locked on the shared public demo account.
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1 text-xs font-semibold text-ink">
                    <span>Full Name</span>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-line bg-surface text-sm font-normal outline-none focus:border-primary focus:ring-3 focus:ring-[var(--ring)]"
                    />
                  </label>

                  <label className="block space-y-1 text-xs font-semibold text-ink">
                    <span>Fleet / Organization Name</span>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={fleetName}
                      onChange={(e) => setFleetName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-line bg-surface text-sm font-normal outline-none focus:border-primary focus:ring-3 focus:ring-[var(--ring)]"
                    />
                  </label>
                </div>

                <CountryPhoneField
                  country={country}
                  phone={phone}
                  onCountryChange={setCountry}
                  onPhoneChange={setPhone}
                />

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    disabled={savingProfile || isSharedDemoAccount}
                    className="px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:brightness-95 disabled:opacity-60 cursor-pointer"
                  >
                    {savingProfile ? 'Saving...' : 'Save Profile'}
                  </button>
                </div>
              </form>

              <form
                onSubmit={handleChangePassword}
                className="bg-surface border border-line rounded-2xl p-6 space-y-4"
              >
                <div className="flex items-center justify-between pb-3 border-b border-line">
                  <div className="flex items-center gap-2">
                    <KeyRound size={17} className="text-primary" />
                    <h3 className="text-base font-bold text-ink">Change Password</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPasswords(!showPasswords)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-subtle hover:text-ink cursor-pointer"
                  >
                    {showPasswords ? <EyeOff size={14} /> : <Eye size={14} />}
                    {showPasswords ? 'Hide' : 'Show'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <label className="block space-y-1 text-xs font-semibold text-ink">
                    <span>Current Password</span>
                    <input
                      type={showPasswords ? 'text' : 'password'}
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-line bg-surface text-sm font-normal outline-none focus:border-primary focus:ring-3 focus:ring-[var(--ring)]"
                    />
                  </label>

                  <label className="block space-y-1 text-xs font-semibold text-ink">
                    <span>New Password</span>
                    <input
                      type={showPasswords ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-line bg-surface text-sm font-normal outline-none focus:border-primary focus:ring-3 focus:ring-[var(--ring)]"
                    />
                  </label>

                  <label className="block space-y-1 text-xs font-semibold text-ink">
                    <span>Confirm New Password</span>
                    <input
                      type={showPasswords ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-line bg-surface text-sm font-normal outline-none focus:border-primary focus:ring-3 focus:ring-[var(--ring)]"
                    />
                  </label>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    disabled={savingPassword || isSharedDemoAccount}
                    className="px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:brightness-95 disabled:opacity-60 cursor-pointer"
                  >
                    {savingPassword ? 'Updating...' : 'Update Password'}
                  </button>
                </div>
              </form>
            </>
          )}

          {tab === 'appearance' && (
            <div className="bg-surface border border-line rounded-2xl p-6 space-y-4">
              <h3 className="text-base font-bold text-ink pb-2 border-b border-line">
                Appearance &amp; UI
              </h3>
              {selectRow('mode', 'Theme', { light: 'Light', dark: 'Dark' })}

              <div className="py-3 border-b border-line space-y-3">
                <span className="text-sm font-medium text-ink block">Accent colour</span>
                <div className="flex flex-wrap items-center gap-2.5">
                  {Object.entries(accents).map(([label, hex]) => (
                    <button
                      key={label}
                      type="button"
                      title={label}
                      aria-label={label}
                      aria-pressed={hex === prefs.accent}
                      className="swatch"
                      style={{ background: hex }}
                      onClick={() => update({ accent: hex })}
                    >
                      {hex === prefs.accent && <Check size={17} />}
                    </button>
                  ))}
                  <input
                    type="color"
                    value={prefs.accent}
                    aria-label="Custom accent colour"
                    onChange={(e) => update({ accent: e.target.value })}
                    className="h-9 w-11 rounded-lg border border-line cursor-pointer"
                  />
                </div>
                <div className="preview-strip">
                  <span className="size-2.5 rounded-full bg-[var(--accent)]" />
                  <span>Workspace preview</span>
                  <span className="primary ms-auto">Selected</span>
                </div>
              </div>

              {selectRow('density', 'Interface density', {
                compact: 'Compact',
                comfortable: 'Comfortable',
                spacious: 'Spacious',
              })}
              {selectRow('scale', 'Text size', {
                small: 'Small',
                default: 'Default',
                large: 'Large',
              })}
              {toggleRow('reduce', 'Reduce motion', 'Minimize transitions and map animations')}
              {toggleRow('rtl', 'Right-to-left layout', 'Mirror layout direction for Arabic')}
            </div>
          )}

          {tab === 'map' && (
            <div className="bg-surface border border-line rounded-2xl p-6 space-y-2">
              <h3 className="text-base font-bold text-ink pb-2 border-b border-line">
                Map Settings
              </h3>
              {selectRow('map', 'Map tile theme', {
                auto: 'Match app theme',
                light: 'Daylight',
                dark: 'Night mode',
              })}
              {selectRow('mapZoom', 'Default zoom level', {
                '10': 'City wide (10)',
                '12': 'District (12)',
                '13': 'Balanced (13)',
                '15': 'Street detail (15)',
              })}
              {toggleRow(
                'mapAutoFollow',
                'Auto-follow selected vehicle',
                'Keep the map centered on the selected tracker as new GPS pings arrive'
              )}
              {toggleRow(
                'mapShowLabels',
                'Show tracker badges & speed pills',
                'Display speed and registration badges over moving trackers'
              )}
              {toggleRow(
                'mapShowLandmarks',
                'Show landmark pins on map',
                'Display saved warehouse, fuel, and geofence landmark markers'
              )}
            </div>
          )}

          {tab === 'units' && (
            <div className="bg-surface border border-line rounded-2xl p-6 space-y-2">
              <h3 className="text-base font-bold text-ink pb-2 border-b border-line">
                Units &amp; Measurement
              </h3>
              {selectRow('unit', 'Speed unit', {
                kmh: 'Kilometers per hour (km/h)',
                mph: 'Miles per hour (mph)',
              })}
              {selectRow('distanceUnit', 'Distance unit', {
                km: 'Kilometers (km)',
                mi: 'Miles (mi)',
              })}
              {selectRow('coordFormat', 'Coordinate format', {
                dd: 'Decimal Degrees (27.1767, 78.0081)',
                dms: 'Degrees Minutes Seconds (27°10′36″N)',
              })}
              {selectRow('date', 'Date format', {
                'en-IN': 'DD/MM/YYYY',
                'en-US': 'MM/DD/YYYY',
                'sv-SE': 'YYYY-MM-DD',
              })}
              {selectRow('clock', 'Time format', {
                auto: 'System default',
                '12': '12-hour (AM/PM)',
                '24': '24-hour',
              })}
              {user.role === 'root' &&
                selectRow('language', 'Console language', {
                  en: 'English',
                  hi: 'हिन्दी (Hindi)',
                  ar: 'العربية (Arabic)',
                })}
            </div>
          )}

          {tab === 'workspace' && (
            <div className="bg-surface border border-line rounded-2xl p-6 space-y-2">
              <h3 className="text-base font-bold text-ink pb-2 border-b border-line">
                Workspace &amp; Defaults
              </h3>
              {selectRow('landing', 'Default page after login', {
                default: 'Role default',
                map: 'Live map',
                trackers: 'Tracker management',
                ...(['root', 'admin'].includes(user.role) ? { users: 'User management' } : {}),
              })}
              <p className="pt-3 text-xs text-subtle" role="status">
                {failed
                  ? 'Browser storage is unavailable. Changes apply for this session only.'
                  : `Preferences are saved locally on this browser for @${user.username}.`}
              </p>
            </div>
          )}

          {tab === 'demo' && isAdminOrRoot && (
            <div className="bg-surface border border-line rounded-2xl p-6 space-y-4">
              <div className="pb-3 border-b border-line">
                <h3 className="text-base font-bold text-ink">Public Fleet Demo Access</h3>
                <p className="text-xs text-subtle mt-1">
                  Let visitors explore GarunYaan without signing up by logging into the shared{' '}
                  <strong>Agra Logistics</strong> (<code>@agra_fleet</code>) fleet account.
                </p>
              </div>

              <label className="flex items-center justify-between gap-4 py-2 cursor-pointer">
                <div>
                  <div className="text-sm font-semibold text-ink">
                    Enable &ldquo;Try Live Fleet Demo&rdquo; on login page
                  </div>
                  <div className="text-xs text-subtle">
                    When turned on, anyone can click Try Live Fleet Demo on /login. Password and
                    profile edits on that shared demo account stay locked automatically.
                  </div>
                </div>
                <input
                  type="checkbox"
                  aria-label="Enable Try Live Fleet Demo on login page"
                  disabled={publicDemoEnabled === null || savingDemoSetting}
                  checked={Boolean(publicDemoEnabled)}
                  onChange={(e) => handleTogglePublicDemo(e.target.checked)}
                  className="size-5 accent-[var(--primary)] cursor-pointer shrink-0"
                />
              </label>

              <p className="text-xs text-subtle" role="status">
                Status:{' '}
                <strong className="text-ink">
                  {publicDemoEnabled === null
                    ? 'Loading...'
                    : publicDemoEnabled
                      ? 'Enabled (visible on /login)'
                      : 'Disabled (hidden from visitors)'}
                </strong>
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
