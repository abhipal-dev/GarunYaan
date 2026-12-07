'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  Users,
  Truck,
  Plus,
  Edit3,
  Check,
  X,
  LogOut,
  MapPin,
  Layers,
  KeyRound,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { clearSession, getStoredToken, getStoredUser } from '@/lib/session';
import type { AuthUser, LicensedVehicle } from '@shared/types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

interface RootOverviewData {
  summary: {
    totalAdmins: number;
    totalFleets: number;
    totalLicensedCapacity: number;
    totalActiveVehicles: number;
  };
  admins: AuthUser[];
  fleets: AuthUser[];
  vehicles: LicensedVehicle[];
}

export default function RootDashboardPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<'admins' | 'fleets' | 'vehicles' | 'structure'>('admins');
  const [data, setData] = useState<RootOverviewData | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Create Admin Form State
  const [admName, setAdmName] = useState('');
  const [admUser, setAdmUser] = useState('');
  const [admPhone, setAdmPhone] = useState('');
  const [admCompany, setAdmCompany] = useState('');
  const [admPass, setAdmPass] = useState('');
  const [admMaxUsers, setAdmMaxUsers] = useState(15);
  const [admMaxVehicles, setAdmMaxVehicles] = useState(50);
  const [submittingAdmin, setSubmittingAdmin] = useState(false);

  // Create Fleet User Form State
  const [fltOwner, setFltOwner] = useState('');
  const [fltUser, setFltUser] = useState('');
  const [fltPhone, setFltPhone] = useState('');
  const [fltName, setFltName] = useState('');
  const [fltPass, setFltPass] = useState('');
  const [fltMaxVehicles, setFltMaxVehicles] = useState(5);
  const [fltParentAdmin, setFltParentAdmin] = useState('');
  const [submittingFleet, setSubmittingFleet] = useState(false);

  // Inline License Edit State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editMaxUsers, setEditMaxUsers] = useState(0);
  const [editMaxVehicles, setEditMaxVehicles] = useState(0);

  const loadOverview = useCallback(async () => {
    const token = getStoredToken();
    const user = getStoredUser();
    setCurrentUser(user);

    if (!token || !user || user.role !== 'root') {
      setReady(true);
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/v1/root/overview`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Unable to load Root overview');
      } else {
        setData(json as RootOverviewData);
      }
    } catch {
      setError('Cannot connect to backend server on port 4000.');
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleLogout = () => {
    clearSession();
    router.push('/login');
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setSubmittingAdmin(true);

    try {
      const token = getStoredToken();
      const res = await fetch(`${API_BASE}/v1/root/admins`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fullName: admName,
          username: admUser,
          phone: admPhone,
          companyName: admCompany,
          password: admPass,
          maxUsers: admMaxUsers,
          maxVehicles: admMaxVehicles,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Failed to create Admin');
        return;
      }

      setNotice(`Admin @${json.admin.username} created (${admMaxUsers} user slots, ${admMaxVehicles} vehicle licenses).`);
      setAdmName('');
      setAdmUser('');
      setAdmPhone('');
      setAdmCompany('');
      setAdmPass('');
      await loadOverview();
    } catch {
      setError('Failed to reach backend API.');
    } finally {
      setSubmittingAdmin(false);
    }
  };

  const handleCreateFleet = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setSubmittingFleet(true);

    try {
      const token = getStoredToken();
      const res = await fetch(`${API_BASE}/v1/fleets/users`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fullName: fltOwner,
          username: fltUser,
          phone: fltPhone,
          fleetName: fltName,
          password: fltPass,
          maxVehicles: fltMaxVehicles,
          parentAdminId: fltParentAdmin || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Failed to create Fleet user');
        return;
      }

      setNotice(`Fleet "${json.fleetUser.fleetName}" provisioned with ${fltMaxVehicles} vehicle licenses.`);
      setFltOwner('');
      setFltUser('');
      setFltPhone('');
      setFltName('');
      setFltPass('');
      await loadOverview();
    } catch {
      setError('Failed to reach backend API.');
    } finally {
      setSubmittingFleet(false);
    }
  };

  const handleSaveLicense = async (target: AuthUser) => {
    setError('');
    setNotice('');
    const token = getStoredToken();
    try {
      const payload: Record<string, unknown> = { maxVehicles: editMaxVehicles };
      if (target.role === 'admin') {
        payload.maxUsers = editMaxUsers;
      }
      const res = await fetch(`${API_BASE}/v1/licenses/${target.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Failed to update license');
        return;
      }
      setEditingId(null);
      setNotice(`Updated licensing quota for @${target.username}.`);
      await loadOverview();
    } catch {
      setError('Unable to reach backend API.');
    }
  };

  const handleToggleStatus = async (target: AuthUser) => {
    setError('');
    setNotice('');
    const token = getStoredToken();
    const nextStatus = target.status === 'active' ? 'suspended' : 'active';
    try {
      const res = await fetch(`${API_BASE}/v1/licenses/${target.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Could not update account status');
        return;
      }
      setNotice(`Account @${target.username} is now ${nextStatus}.`);
      await loadOverview();
    } catch {
      setError('Unable to reach backend API.');
    }
  };

  if (!ready) {
    return (
      <div className="min-h-screen bg-[#f4f8fd] flex items-center justify-center text-sm text-slate-600">
        Loading Root Console...
      </div>
    );
  }

  if (!currentUser || currentUser.role !== 'root') {
    return (
      <div className="min-h-screen bg-[#f4f8fd] flex flex-col items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-7 shadow-sm text-center space-y-5">
          <div className="mx-auto w-12 h-12 rounded-xl bg-blue-50 text-[#1467e8] flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-bold text-[#102c4a]">Root Access Required</h1>
            <p className="text-sm text-slate-600">
              {currentUser
                ? `You are signed in as @${currentUser.username} (${currentUser.role}). Sign in with your Root account to manage Admins and vehicle licensing.`
                : 'Sign in with your Root username or mobile number to access platform licensing.'}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
            <Link
              href="/login"
              className="px-5 py-2.5 rounded-xl bg-[#FF7A00] hover:bg-[#EA580C] text-white text-sm font-semibold"
            >
              Go to Login
            </Link>
            {currentUser && (
              <button
                type="button"
                onClick={handleLogout}
                className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer"
              >
                Switch Account
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f8fd] text-[#102c4a] flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-[#061a31] text-white border-b border-white/10">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link href="/">
              <BrandLogo dark />
            </Link>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-sky-200">
              <ShieldCheck className="w-3.5 h-3.5 text-[#70cf4f]" />
              Root Platform &amp; Licensing
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs font-semibold">
            <span className="hidden md:inline text-slate-300">
              @{currentUser.username} · +91 {currentUser.phone}
            </span>
            <Link
              href="/fleet"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
            >
              <MapPin className="w-3.5 h-3.5 text-[#FF9E44]" />
              <span>Live Fleet Map</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/20 text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-8 py-8 space-y-6">
        {/* KPI Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Admins / Partners
            </div>
            <div className="font-display text-3xl font-bold text-[#102c4a] mt-1">
              {data?.summary.totalAdmins ?? 0}
            </div>
            <div className="text-xs text-slate-500 mt-1">Manage user &amp; vehicle quotas</div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Customer Fleets / Users
            </div>
            <div className="font-display text-3xl font-bold text-[#102c4a] mt-1">
              {data?.summary.totalFleets ?? 0}
            </div>
            <div className="text-xs text-slate-500 mt-1">Each customer owns a Fleet workspace</div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Licensed Vehicle Cap
            </div>
            <div className="font-display text-3xl font-bold text-[#1467e8] mt-1">
              {data?.summary.totalLicensedCapacity ?? 0}
            </div>
            <div className="text-xs text-slate-500 mt-1">Total slots allotted to fleets</div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Active Vehicles Used
            </div>
            <div className="font-display text-3xl font-bold text-[#EA580C] mt-1">
              {data?.summary.totalActiveVehicles ?? 0}
            </div>
            <div className="text-xs text-slate-500 mt-1">Consumed from fleet licenses</div>
          </div>
        </div>

        {/* Feedback Banners */}
        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700 font-medium">
            {error}
          </div>
        )}
        {notice && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 font-medium">
            {notice}
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
          {[
            { id: 'admins', label: 'Admins & User Quotas', Icon: ShieldCheck },
            { id: 'fleets', label: 'Fleets & Vehicle Licenses', Icon: Users },
            { id: 'vehicles', label: 'Licensed Vehicles', Icon: Truck },
            { id: 'structure', label: 'Licensing Hierarchy Guide', Icon: Layers },
          ].map((item) => {
            const Icon = item.Icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as typeof tab)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#061a31] text-white'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: Admins & Quotas */}
        {tab === 'admins' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Create Admin Form */}
            <form
              onSubmit={handleCreateAdmin}
              className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4"
            >
              <div className="space-y-1">
                <h2 className="font-display text-lg font-bold text-[#102c4a] flex items-center gap-2">
                  <Plus className="w-4 h-4 text-[#FF7A00]" />
                  <span>Create Admin &amp; License Pool</span>
                </h2>
                <p className="text-xs text-slate-500">
                  Set how many customer users and total vehicle licenses this Admin can allocate.
                </p>
              </div>

              <div className="space-y-3 text-sm">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Admin Full Name</label>
                  <input
                    required
                    value={admName}
                    onChange={(e) => setAdmName(e.target.value)}
                    placeholder="e.g. Rajesh Verma"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-[#1467e8] outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Username</label>
                    <input
                      required
                      value={admUser}
                      onChange={(e) => setAdmUser(e.target.value)}
                      placeholder="admin_delhi"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-[#1467e8] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile (+91)</label>
                    <input
                      required
                      value={admPhone}
                      onChange={(e) => setAdmPhone(e.target.value)}
                      placeholder="98XXXXXXXX"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-[#1467e8] outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Partner / Region Name
                  </label>
                  <input
                    required
                    value={admCompany}
                    onChange={(e) => setAdmCompany(e.target.value)}
                    placeholder="e.g. NCR Fleet Distributors"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-[#1467e8] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Login Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={admPass}
                    onChange={(e) => setAdmPass(e.target.value)}
                    placeholder="Minimum 6 chars"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-[#1467e8] outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Max Users Allowed
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10000}
                      required
                      value={admMaxUsers}
                      onChange={(e) => setAdmMaxUsers(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-[#1467e8] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Vehicle License Pool
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={100000}
                      required
                      value={admMaxVehicles}
                      onChange={(e) => setAdmMaxVehicles(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-[#1467e8] outline-none"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={submittingAdmin}
                className="w-full py-2.5 rounded-xl bg-[#FF7A00] hover:bg-[#EA580C] disabled:opacity-60 text-white text-sm font-bold cursor-pointer transition-colors"
              >
                {submittingAdmin ? 'Creating Admin...' : 'Create Admin Account'}
              </button>
            </form>

            {/* Admins List */}
            <div className="lg:col-span-8 space-y-3">
              {data?.admins.map((admin) => {
                const isEditing = editingId === admin.id;
                const userPct = Math.min(
                  100,
                  Math.round((admin.license.usedUsers / Math.max(1, admin.license.maxUsers)) * 100)
                );
                const vehPct = Math.min(
                  100,
                  Math.round((admin.license.usedVehicles / Math.max(1, admin.license.maxVehicles)) * 100)
                );

                return (
                  <div
                    key={admin.id}
                    className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-display font-bold text-lg text-[#102c4a]">
                            {admin.fleetName}
                          </h3>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                              admin.status === 'active'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                          >
                            {admin.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Admin: <strong className="text-[#102c4a]">{admin.fullName}</strong> ·{' '}
                          <span className="font-mono text-[#1467e8]">@{admin.username}</span> · +91{' '}
                          {admin.phone}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {!isEditing ? (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(admin.id);
                              setEditMaxUsers(admin.license.maxUsers);
                              setEditMaxVehicles(admin.license.maxVehicles);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit Quotas</span>
                          </button>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleSaveLicense(admin)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1467e8] text-white text-xs font-semibold cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Save</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="p-1.5 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-50 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(admin)}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          {admin.status === 'active' ? 'Suspend' : 'Activate'}
                        </button>
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Max Users / Fleets Allowed
                          </label>
                          <input
                            type="number"
                            min={admin.license.usedUsers}
                            value={editMaxUsers}
                            onChange={(e) => setEditMaxUsers(Number(e.target.value))}
                            className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Max Vehicle Licenses Pool
                          </label>
                          <input
                            type="number"
                            min={admin.license.usedVehicles}
                            value={editMaxVehicles}
                            onChange={(e) => setEditMaxVehicles(Number(e.target.value))}
                            className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-3 rounded-xl bg-[#f7fafe] border border-slate-200/80 space-y-2">
                          <div className="flex justify-between text-xs font-semibold">
                            <span className="text-slate-600">User / Fleet Accounts Used</span>
                            <span className="text-[#102c4a]">
                              {admin.license.usedUsers} / {admin.license.maxUsers}
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                            <div
                              className="h-full bg-[#1467e8] rounded-full"
                              style={{ width: `${userPct}%` }}
                            />
                          </div>
                        </div>

                        <div className="p-3 rounded-xl bg-[#f7fafe] border border-slate-200/80 space-y-2">
                          <div className="flex justify-between text-xs font-semibold">
                            <span className="text-slate-600">Vehicle Pool Allotted</span>
                            <span className="text-[#102c4a]">
                              {admin.license.usedVehicles} / {admin.license.maxVehicles}
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                            <div
                              className="h-full bg-[#FF7A00] rounded-full"
                              style={{ width: `${vehPct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: Fleets & Vehicle Licenses */}
        {tab === 'fleets' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleCreateFleet}
              className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4"
            >
              <div className="space-y-1">
                <h2 className="font-display text-lg font-bold text-[#102c4a] flex items-center gap-2">
                  <Plus className="w-4 h-4 text-[#FF7A00]" />
                  <span>Provision Customer Fleet</span>
                </h2>
                <p className="text-xs text-slate-500">
                  Assign a Fleet account under Root or an Admin with an exact vehicle license limit.
                </p>
              </div>

              <div className="space-y-3 text-sm">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Owner Name</label>
                  <input
                    required
                    value={fltOwner}
                    onChange={(e) => setFltOwner(e.target.value)}
                    placeholder="e.g. Manoj Gupta"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Fleet / Business Name</label>
                  <input
                    required
                    value={fltName}
                    onChange={(e) => setFltName(e.target.value)}
                    placeholder="e.g. Yamuna Freight Carriers"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Username</label>
                    <input
                      required
                      value={fltUser}
                      onChange={(e) => setFltUser(e.target.value)}
                      placeholder="yamuna_fleet"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile (+91)</label>
                    <input
                      required
                      value={fltPhone}
                      onChange={(e) => setFltPhone(e.target.value)}
                      placeholder="98XXXXXXXX"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={fltPass}
                    onChange={(e) => setFltPass(e.target.value)}
                    placeholder="Minimum 6 chars"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Parent Admin</label>
                    <select
                      value={fltParentAdmin}
                      onChange={(e) => setFltParentAdmin(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                    >
                      <option value="">Direct (Root)</option>
                      {data?.admins.map((a) => (
                        <option key={a.id} value={a.id}>
                          @{a.username} ({a.fleetName})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Vehicle License Cap
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10000}
                      required
                      value={fltMaxVehicles}
                      onChange={(e) => setFltMaxVehicles(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 outline-none"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={submittingFleet}
                className="w-full py-2.5 rounded-xl bg-[#061a31] hover:bg-[#0d2c4f] text-white text-sm font-bold cursor-pointer transition-colors"
              >
                {submittingFleet ? 'Provisioning...' : 'Create Fleet Account'}
              </button>
            </form>

            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3.5">Fleet &amp; Owner</th>
                      <th className="px-5 py-3.5">Login Credentials</th>
                      <th className="px-5 py-3.5">Vehicle License</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data?.fleets.map((fleet) => {
                      const isEditing = editingId === fleet.id;
                      return (
                        <tr key={fleet.id} className="hover:bg-slate-50/60">
                          <td className="px-5 py-4">
                            <div className="font-bold text-[#102c4a]">{fleet.fleetName}</div>
                            <div className="text-xs text-slate-500">{fleet.fullName}</div>
                          </td>
                          <td className="px-5 py-4 text-xs">
                            <div className="font-mono text-[#1467e8]">@{fleet.username}</div>
                            <div className="text-slate-600">+91 {fleet.phone}</div>
                          </td>
                          <td className="px-5 py-4">
                            {isEditing ? (
                              <input
                                type="number"
                                min={fleet.license.usedVehicles}
                                value={editMaxVehicles}
                                onChange={(e) => setEditMaxVehicles(Number(e.target.value))}
                                className="w-20 px-2 py-1 rounded border border-slate-300 text-xs"
                              />
                            ) : (
                              <div className="text-xs font-bold text-[#102c4a]">
                                {fleet.license.usedVehicles} / {fleet.license.maxVehicles} Vehicles
                              </div>
                            )}
                          </td>
                          <td className="px-5 py-4">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                                fleet.status === 'active'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-rose-50 text-rose-700'
                              }`}
                            >
                              {fleet.status}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-right space-x-2 whitespace-nowrap">
                            {isEditing ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleSaveLicense(fleet)}
                                  className="px-2.5 py-1 rounded bg-[#1467e8] text-white text-xs font-semibold cursor-pointer"
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingId(null)}
                                  className="px-2.5 py-1 rounded border border-slate-300 text-xs cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingId(fleet.id);
                                  setEditMaxVehicles(fleet.license.maxVehicles);
                                }}
                                className="px-2.5 py-1 rounded border border-slate-300 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
                              >
                                License Limit
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(fleet)}
                              className="px-2.5 py-1 rounded border border-slate-300 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
                            >
                              {fleet.status === 'active' ? 'Suspend' : 'Activate'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: All Vehicles & Pairing Codes */}
        {tab === 'vehicles' && (
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Vehicle</th>
                    <th className="px-5 py-3.5">Fleet Workspace</th>
                    <th className="px-5 py-3.5">Driver</th>
                    <th className="px-5 py-3.5">App Pairing Code</th>
                    <th className="px-5 py-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data?.vehicles.map((v) => (
                    <tr key={v.vehicleId} className="hover:bg-slate-50/60">
                      <td className="px-5 py-4">
                        <div className="font-bold text-[#102c4a]">{v.registrationNumber}</div>
                        <div className="text-xs text-slate-500">{v.vehicleLabel}</div>
                      </td>
                      <td className="px-5 py-4 text-xs font-semibold text-slate-700">{v.fleetName}</td>
                      <td className="px-5 py-4 text-xs text-slate-700">
                        <div>{v.driverName}</div>
                        {v.driverPhone && <div className="text-slate-500">+91 {v.driverPhone}</div>}
                      </td>
                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-orange-50 border border-orange-200 font-mono text-xs font-bold text-[#EA580C]">
                          <KeyRound className="w-3.5 h-3.5" />
                          {v.pairingCode}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold uppercase">
                          {v.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: Platform Structure & Licensing Guide */}
        {tab === 'structure' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                tier: 'TIER 1 · ROOT (OWNER)',
                title: 'Platform Super Owner',
                points: [
                  'Full control of GarunYaan platform',
                  'Creates Admins & sets User + Vehicle License Pools',
                  'Can override any limit or suspend accounts',
                  'Log in via username OR +91 mobile',
                ],
              },
              {
                tier: 'TIER 2 · ADMIN (PARTNER)',
                title: 'Regional / Reseller Admin',
                points: [
                  'Creates customer User/Fleet accounts up to maxUsers',
                  'Allocates vehicle licenses from Admin maxVehicles pool',
                  'Cannot exceed quota assigned by Root',
                  'Monitors all fleets under their branch',
                ],
              },
              {
                tier: 'TIER 3 · USER / FLEET',
                title: 'Customer Fleet Workspace',
                points: [
                  'Every customer User owns one Fleet workspace',
                  'Can add vehicles strictly up to maxVehicles license',
                  'Generates 6-digit phone pairing codes per vehicle',
                  'Views live map, trips & WhatsApp share links',
                ],
              },
              {
                tier: 'TIER 4 · DRIVER & VIEWER',
                title: 'Vehicle Beacon & Viewers',
                points: [
                  'Driver pairs phone via 6-digit code & toggles On Duty',
                  'Consumes 1 vehicle license per active truck/bus',
                  'Read-only Viewers watch assigned trucks or buses',
                  'Clean role isolation across tenants',
                ],
              },
            ].map((card) => (
              <div
                key={card.tier}
                className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-3"
              >
                <div className="text-[11px] font-bold tracking-wider uppercase text-[#1467e8]">
                  {card.tier}
                </div>
                <h3 className="font-display font-bold text-lg text-[#102c4a]">{card.title}</h3>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-600 list-disc pl-4">
                  {card.points.map((pt) => (
                    <li key={pt}>{pt}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
