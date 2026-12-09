'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldCheck, LogOut, MapPin } from 'lucide-react';
import { ALL_PERMISSIONS, type PermissionKey } from '@shared/permissions';
import type { AuthUser, LicensedVehicle } from '@shared/types';
import { BrandLogo } from '@/components/BrandLogo';
import { UserManagementSection } from '@/components/root/UserManagementSection';
import { TrackersManagementSection } from '@/components/root/TrackersManagementSection';
import { clearSession, getStoredToken, getStoredUser } from '@/lib/session';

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
  const [actorPermissions, setActorPermissions] = useState<PermissionKey[]>(ALL_PERMISSIONS);
  const [tab, setTab] = useState<'users' | 'trackers'>('users');
  const [ready, setReady] = useState(false);
  const [banner, setBanner] = useState<{ text: string; isError: boolean } | null>(null);

  const loadData = useCallback(async () => {
    const token = getStoredToken();
    const user = getStoredUser();
    setCurrentUser(user);
    if (!token || !user || (user.role !== 'admin' && user.role !== 'root')) {
      setReady(true);
      return;
    }

    try {
      const [ovRes, usersRes] = await Promise.all([
        fetch(`${API_BASE}/v1/admin/overview`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_BASE}/v1/users`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      if (ovRes.ok) {
        const ovJson = await ovRes.json();
        setData(ovJson as AdminOverviewData);
      }
      if (usersRes.ok) {
        const uJson = await usersRes.json();
        setActorPermissions(uJson.actorPermissions || user.permissions || []);
      }
    } catch {
      setBanner({ text: 'Cannot reach backend on port 4000.', isError: true });
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const t = (_k: string, fallback: string) => fallback;

  if (!ready) {
    return (
      <div className="gy-ui-shell min-h-screen bg-[#eff3f8] flex items-center justify-center text-sm text-slate-600">
        Loading Admin Portal...
      </div>
    );
  }

  if (!currentUser || (currentUser.role !== 'admin' && currentUser.role !== 'root')) {
    return (
      <div className="gy-ui-shell min-h-screen bg-[#eff3f8] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-7 text-center space-y-4">
          <h1 className="font-display text-2xl font-bold text-[#102c4a]">Admin Access Required</h1>
          <p className="text-sm text-slate-600">
            Log in with an Admin account to manage your sub-users and vehicle licenses.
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
    <div className="gy-ui-shell min-h-screen bg-[#eff3f8] text-[#102c4a] flex flex-col">
      <header className="sticky top-0 z-30 bg-[#061a31] text-white border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link href="/">
              <BrandLogo dark />
            </Link>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold text-sky-200">
              <ShieldCheck className="w-3.5 h-3.5 text-[#70cf4f]" />
              {data?.admin.fleetName || currentUser.fleetName}
            </span>
          </div>

          <div className="flex items-center gap-2.5 text-xs font-semibold">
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

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
            <div className="text-xs font-semibold uppercase text-slate-500">Your Sub-User Slots</div>
            <div className="gy-ui-num text-2xl font-bold text-[#102c4a] mt-1">
              {adminLicense.usedUsers} / {adminLicense.maxUsers}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
            <div className="text-xs font-semibold uppercase text-slate-500">Vehicle License Pool</div>
            <div className="gy-ui-num text-2xl font-bold text-[#1467e8] mt-1">
              {adminLicense.usedVehicles} / {adminLicense.maxVehicles}
              <span className="text-xs font-normal text-slate-500 ml-2">
                ({remainingVehicles} free)
              </span>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
            <div className="text-xs font-semibold uppercase text-slate-500">Inherited Features</div>
            <div className="gy-ui-num text-2xl font-bold text-emerald-700 mt-1">
              {actorPermissions.length} Active
            </div>
          </div>
        </div>

        {/* Sub-Navigation Pills */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('users')}
            className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
              tab === 'users' ? 'bg-[#061a31] text-white' : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            Sub-Users Management
          </button>
          <button
            type="button"
            onClick={() => setTab('trackers')}
            className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
              tab === 'trackers' ? 'bg-[#061a31] text-white' : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            Trackers Management
          </button>
        </div>

        {banner && (
          <div
            className={`p-3.5 rounded-xl border text-xs sm:text-sm font-medium ${
              banner.isError
                ? 'bg-rose-50 border-rose-200 text-rose-700'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            {banner.text}
          </div>
        )}

        {tab === 'users' && (
          <UserManagementSection
            actorRole={currentUser.role}
            actorPermissions={actorPermissions}
            actorLicense={adminLicense}
            users={data?.fleets || []}
            onRefresh={loadData}
            onMessage={(text, isError = false) => setBanner({ text, isError })}
            t={t}
          />
        )}

        {tab === 'trackers' && (
          <TrackersManagementSection
            fleets={data?.fleets || []}
            vehicles={data?.vehicles || []}
            onRefresh={loadData}
            onMessage={(text, isError = false) => setBanner({ text, isError })}
            t={t}
          />
        )}
      </main>
    </div>
  );
}
