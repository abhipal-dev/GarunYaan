'use client';

import React, { useState } from 'react';
import { Plus, Search, Edit3, Check, X } from 'lucide-react';
import { CountryPhoneField } from '@/components/CountryPhoneField';
import { getStoredToken } from '@/lib/session';
import type { AuthUser } from '@shared/types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

interface UserManagementSectionProps {
  admins: AuthUser[];
  fleets: AuthUser[];
  onRefresh: () => Promise<void>;
  onMessage: (notice: string, isError?: boolean) => void;
  t: (key: string, fallback: string) => string;
}

export function UserManagementSection({
  admins,
  fleets,
  onRefresh,
  onMessage,
  t,
}: UserManagementSectionProps) {
  const [filterRole, setFilterRole] = useState<'all' | 'admin' | 'fleet'>('all');
  const [search, setSearch] = useState('');
  const [createType, setCreateType] = useState<'none' | 'admin' | 'fleet'>('none');

  // Shared new-account fields
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [country, setCountry] = useState('IN');
  const [phone, setPhone] = useState('');
  const [orgName, setOrgName] = useState('');
  const [password, setPassword] = useState('');
  const [maxUsers, setMaxUsers] = useState(10);
  const [maxVehicles, setMaxVehicles] = useState(25);
  const [parentAdminId, setParentAdminId] = useState('');
  const [saving, setSaving] = useState(false);

  // Inline quota edit
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editUsers, setEditUsers] = useState(0);
  const [editVehicles, setEditVehicles] = useState(0);

  const resetForm = () => {
    setFullName('');
    setUsername('');
    setPhone('');
    setOrgName('');
    setPassword('');
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const token = getStoredToken();

    try {
      const isAdmin = createType === 'admin';
      const url = isAdmin ? `${API_BASE}/v1/root/admins` : `${API_BASE}/v1/fleets/users`;
      const body = isAdmin
        ? {
            fullName,
            username,
            country,
            phone,
            companyName: orgName,
            password,
            maxUsers,
            maxVehicles,
          }
        : {
            fullName,
            username,
            country,
            phone,
            fleetName: orgName,
            password,
            maxVehicles,
            parentAdminId: parentAdminId || undefined,
          };

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) {
        onMessage(json.error || 'Could not create account', true);
        return;
      }

      onMessage(`Created @${username} (${isAdmin ? 'Admin' : 'Fleet'}) successfully.`);
      resetForm();
      setCreateType('none');
      await onRefresh();
    } catch {
      onMessage('Cannot reach backend server on port 4000.', true);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveQuota = async (account: AuthUser) => {
    const token = getStoredToken();
    try {
      const payload: Record<string, number> = { maxVehicles: editVehicles };
      if (account.role === 'admin') payload.maxUsers = editUsers;

      const res = await fetch(`${API_BASE}/v1/licenses/${account.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        onMessage(json.error || 'Unable to update license', true);
        return;
      }

      setEditingId(null);
      onMessage(`Updated license limits for @${account.username}.`);
      await onRefresh();
    } catch {
      onMessage('Unable to save changes.', true);
    }
  };

  const handleToggleStatus = async (account: AuthUser) => {
    const token = getStoredToken();
    const nextStatus = account.status === 'active' ? 'suspended' : 'active';
    try {
      const res = await fetch(`${API_BASE}/v1/licenses/${account.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) {
        const json = await res.json();
        onMessage(json.error || 'Unable to change status', true);
        return;
      }
      onMessage(`@${account.username} marked ${nextStatus}.`);
      await onRefresh();
    } catch {
      onMessage('Unable to reach server.', true);
    }
  };

  const combined = [...admins, ...fleets].filter((u) => {
    if (filterRole !== 'all' && u.role !== filterRole) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      u.fullName.toLowerCase().includes(q) ||
      u.username.toLowerCase().includes(q) ||
      u.fleetName.toLowerCase().includes(q) ||
      u.phone.includes(q)
    );
  });

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: `All (${admins.length + fleets.length})` },
            { id: 'admin', label: `Admins (${admins.length})` },
            { id: 'fleet', label: `Fleet Users (${fleets.length})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilterRole(item.id as typeof filterRole)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                filterRole === item.id
                  ? 'bg-[#061a31] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`${t('SEARCH', 'Search')} users or fleets...`}
              className="pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs sm:text-sm outline-none focus:border-[#1467e8]"
            />
          </div>

          <button
            type="button"
            onClick={() => setCreateType(createType === 'admin' ? 'none' : 'admin')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FF7A00] hover:bg-[#EA580C] text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t('ADD_ADMIN', 'Add Admin')}</span>
          </button>

          <button
            type="button"
            onClick={() => setCreateType(createType === 'fleet' ? 'none' : 'fleet')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1467e8] hover:bg-blue-600 text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t('ADD_FLEET', 'Add Fleet User')}</span>
          </button>
        </div>
      </div>

      {/* Collapsible Creation Form */}
      {createType !== 'none' && (
        <form
          onSubmit={handleCreate}
          className="bg-white border border-blue-200 rounded-2xl p-5 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-[#102c4a]">
              {createType === 'admin' ? t('ADD_ADMIN', 'Add Admin') : t('ADD_FLEET', 'Add Fleet User')}
            </h3>
            <button
              type="button"
              onClick={() => setCreateType('none')}
              className="text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Full Name"
              className="px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#1467e8]"
            />
            <input
              required
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              placeholder={createType === 'admin' ? 'Partner / Region Name' : 'Fleet / Business Name'}
              className="px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#1467e8]"
            />
            <input
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Username (login)"
              className="px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#1467e8]"
            />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password (min 6 chars)"
              className="px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#1467e8]"
            />
            <div className="sm:col-span-2">
              <CountryPhoneField
                compact
                country={country}
                onCountryChange={setCountry}
                phone={phone}
                onPhoneChange={setPhone}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4 pt-2 border-t border-slate-100">
            <div className="flex flex-wrap gap-3 text-xs">
              {createType === 'admin' ? (
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Max Users Allowed</label>
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    value={maxUsers}
                    onChange={(e) => setMaxUsers(Number(e.target.value))}
                    className="w-28 px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              ) : (
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Under Admin</label>
                  <select
                    value={parentAdminId}
                    onChange={(e) => setParentAdminId(e.target.value)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm"
                  >
                    <option value="">Direct (Root)</option>
                    {admins.map((a) => (
                      <option key={a.id} value={a.id}>
                        @{a.username} ({a.fleetName})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-600 mb-1">
                  {createType === 'admin' ? 'Vehicle Pool Limit' : 'Vehicle License Limit'}
                </label>
                <input
                  type="number"
                  min={1}
                  max={100000}
                  value={maxVehicles}
                  onChange={(e) => setMaxVehicles(Number(e.target.value))}
                  className="w-28 px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCreateType('none')}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                {t('CANCEL', 'Cancel')}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-[#061a31] hover:bg-[#0d2d52] text-white text-xs font-bold cursor-pointer"
              >
                {saving ? 'Saving...' : t('SAVE', 'Save')}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Accounts List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {combined.map((account) => {
          const isEditing = editingId === account.id;
          const isAdmin = account.role === 'admin';
          const vehPct = Math.min(
            100,
            Math.round((account.license.usedVehicles / Math.max(1, account.license.maxVehicles)) * 100)
          );

          return (
            <div
              key={account.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                        isAdmin ? 'bg-blue-50 text-[#1467e8]' : 'bg-orange-50 text-[#EA580C]'
                      }`}
                    >
                      {account.role}
                    </span>
                    <h3 className="font-display font-bold text-base text-[#102c4a]">
                      {account.fleetName}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    {account.fullName} · <span className="font-mono text-[#1467e8]">@{account.username}</span>{' '}
                    · {account.country}
                    {account.phone ? ` (${account.dialCode} ${account.phone})` : ''}
                  </p>
                </div>

                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    account.status === 'active'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {account.status === 'active' ? t('ACTIVE', 'Active') : t('SUSPENDED', 'Suspended')}
                </span>
              </div>

              {isEditing ? (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-end gap-3 text-xs">
                  {isAdmin && (
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Max Users</label>
                      <input
                        type="number"
                        min={account.license.usedUsers}
                        value={editUsers}
                        onChange={(e) => setEditUsers(Number(e.target.value))}
                        className="w-24 px-2.5 py-1.5 rounded border border-slate-300 bg-white"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      {isAdmin ? 'Vehicle Pool' : 'Max Vehicles'}
                    </label>
                    <input
                      type="number"
                      min={account.license.usedVehicles}
                      value={editVehicles}
                      onChange={(e) => setEditVehicles(Number(e.target.value))}
                      className="w-24 px-2.5 py-1.5 rounded border border-slate-300 bg-white"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 ml-auto">
                    <button
                      type="button"
                      onClick={() => handleSaveQuota(account)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1467e8] text-white font-semibold cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{t('SAVE', 'Save')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-slate-600 cursor-pointer"
                    >
                      {t('CANCEL', 'Cancel')}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  {isAdmin && (
                    <div className="flex justify-between text-xs text-slate-600">
                      <span>Users Quota</span>
                      <strong className="text-[#102c4a]">
                        {account.license.usedUsers} / {account.license.maxUsers}
                      </strong>
                    </div>
                  )}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-slate-600">
                      <span>{isAdmin ? 'Vehicle Pool Allotted' : 'Vehicles Licensed'}</span>
                      <strong className="text-[#102c4a]">
                        {account.license.usedVehicles} / {account.license.maxVehicles}
                      </strong>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${isAdmin ? 'bg-[#1467e8]' : 'bg-[#FF7A00]'}`}
                        style={{ width: `${vehPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(account.id);
                    setEditUsers(account.license.maxUsers);
                    setEditVehicles(account.license.maxVehicles);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold text-slate-700 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>{t('LICENSING', 'Licensing')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleStatus(account)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold text-slate-700 cursor-pointer"
                >
                  {account.status === 'active' ? 'Suspend' : 'Activate'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
