'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldCheck, Plus, LogOut, MapPin, Truck } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { CountryPhoneField } from '@/components/CountryPhoneField';
import { clearSession, getStoredToken, getStoredUser } from '@/lib/session';
import type { AuthUser, LicensedVehicle } from '@shared/types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

interface AdminOverviewData {
  admin: AuthUser;
  fleets: AuthUser[];
  vehicles: LicensedVehicle[];
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [country, setCountry] = useState('IN');
  const [phone, setPhone] = useState('');
  const [fleetName, setFleetName] = useState('');
  const [password, setPassword] = useState('');
  const [maxVehicles, setMaxVehicles] = useState(3);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    const token = getStoredToken();
    const user = getStoredUser();
    setCurrentUser(user);
    if (!token || !user || (user.role !== 'admin' && user.role !== 'root')) {
      setReady(true);
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/v1/admin/overview`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Could not load Admin overview');
      } else {
        setData(json as AdminOverviewData);
      }
    } catch {
      setError('Cannot reach backend on port 4000.');
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateFleet = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      const token = getStoredToken();
      const res = await fetch(`${API_BASE}/v1/fleets/users`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fullName,
          username,
          country,
          phone,
          fleetName,
          password,
          maxVehicles,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Unable to create fleet user');
        return;
      }
      setNotice(`Fleet "${json.fleetUser.fleetName}" created with ${maxVehicles} vehicle licenses.`);
      setFullName('');
      setUsername('');
      setPhone('');
      setFleetName('');
      setPassword('');
      await loadData();
    } catch {
      setError('Cannot reach backend API.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!ready) {
    return (
      <div className="min-h-screen bg-[#f4f8fd] flex items-center justify-center text-sm text-slate-600">
        Loading Admin Portal...
      </div>
    );
  }

  if (!currentUser || (currentUser.role !== 'admin' && currentUser.role !== 'root')) {
    return (
      <div className="min-h-screen bg-[#f4f8fd] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-7 text-center space-y-4">
          <h1 className="font-display text-2xl font-bold text-[#102c4a]">Admin Access Required</h1>
          <p className="text-sm text-slate-600">
            Log in with an Admin account to manage customer fleets and allocate vehicle licenses.
          </p>
          <Link
            href="/login"
            className="inline-block px-5 py-2.5 rounded-xl bg-[#FF7A00] text-white text-sm font-semibold"
          >
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  const adminLicense = data?.admin.license ?? currentUser.license;
  const remainingVehicles = Math.max(0, adminLicense.maxVehicles - adminLicense.usedVehicles);

  return (
    <div className="min-h-screen bg-[#f4f8fd] text-[#102c4a] flex flex-col">
      <header className="sticky top-0 z-30 bg-[#061a31] text-white border-b border-white/10">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link href="/">
              <BrandLogo dark />
            </Link>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold text-sky-200">
              <ShieldCheck className="w-3.5 h-3.5 text-[#70cf4f]" />
              Admin Licensing Portal · {data?.admin.fleetName || currentUser.fleetName}
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs font-semibold">
            {currentUser.role === 'root' && (
              <Link
                href="/root"
                className="px-3 py-1.5 rounded-lg bg-[#FF7A00] text-white hover:bg-[#EA580C]"
              >
                Root Console
              </Link>
            )}
            <Link
              href="/fleet"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20"
            >
              <MapPin className="w-3.5 h-3.5 text-[#FF9E44]" />
              <span>Live Fleet Map</span>
            </Link>
            <button
              type="button"
              onClick={() => {
                clearSession();
                router.push('/login');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/20 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-8 py-8 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <div className="text-xs font-bold uppercase text-slate-500">Customer User Slots</div>
            <div className="font-display text-3xl font-bold text-[#102c4a] mt-1">
              {adminLicense.usedUsers} / {adminLicense.maxUsers}
            </div>
            <div className="text-xs text-slate-500 mt-1">Allowed by Root</div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <div className="text-xs font-bold uppercase text-slate-500">Vehicle Pool Allotted</div>
            <div className="font-display text-3xl font-bold text-[#1467e8] mt-1">
              {adminLicense.usedVehicles} / {adminLicense.maxVehicles}
            </div>
            <div className="text-xs text-slate-500 mt-1">{remainingVehicles} licenses free to assign</div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <div className="text-xs font-bold uppercase text-slate-500">Active Fleet Vehicles</div>
            <div className="font-display text-3xl font-bold text-[#EA580C] mt-1">
              {data?.vehicles.length ?? 0}
            </div>
            <div className="text-xs text-slate-500 mt-1">Across customer workspaces</div>
          </div>
        </div>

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

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreateFleet}
            className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-[#102c4a] flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#FF7A00]" />
              <span>Add Customer Fleet User</span>
            </h2>
            <div className="space-y-3 text-sm">
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Customer Full Name"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 outline-none"
              />
              <input
                required
                value={fleetName}
                onChange={(e) => setFleetName(e.target.value)}
                placeholder="Fleet / Business Name"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 outline-none"
              />
              <input
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Username (e.g. city_logistics)"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 outline-none"
              />
              <CountryPhoneField
                compact
                country={country}
                onCountryChange={setCountry}
                phone={phone}
                onPhoneChange={setPhone}
              />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min 6 chars)"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 outline-none"
              />
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Vehicle Licenses Allowed (Remaining pool: {remainingVehicles})
                </label>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, remainingVehicles)}
                  required
                  value={maxVehicles}
                  onChange={(e) => setMaxVehicles(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 outline-none"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-[#FF7A00] hover:bg-[#EA580C] text-white text-sm font-bold cursor-pointer"
            >
              {submitting ? 'Creating...' : 'Create Customer Fleet'}
            </button>
          </form>

          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-[#102c4a] flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#1467e8]" />
                <span>Your Managed Fleets</span>
              </h2>
            </div>
            <div className="divide-y divide-slate-100">
              {data?.fleets.length === 0 && (
                <div className="p-6 text-sm text-slate-500">No fleets created under this Admin yet.</div>
              )}
              {data?.fleets.map((f) => (
                <div key={f.id} className="px-5 py-4 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="font-bold text-[#102c4a]">{f.fleetName}</div>
                    <div className="text-xs text-slate-600">
                      {f.fullName} · <span className="font-mono text-[#1467e8]">@{f.username}</span> ·{' '}
                      {f.country}
                      {f.phone ? ` (${f.dialCode} ${f.phone})` : ''}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-bold text-[#102c4a]">
                      {f.license.usedVehicles} / {f.license.maxVehicles} Vehicles Used
                    </div>
                    <div className="text-[11px] text-slate-500 uppercase">{f.status}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
