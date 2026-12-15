'use client';
import { LoadingWorkspace, Toast } from '@/components/ui/Feedback';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { type PermissionKey } from '@shared/permissions';
import type { AuthUser, LicensedVehicle } from '@shared/types';
import { OverviewSection } from '@/components/root/OverviewSection';
import { FleetWorkspace } from '@/components/FleetWorkspace';
import { UserManagementSection } from '@/components/root/UserManagementSection';
import { TrackersManagementSection } from '@/components/root/TrackersManagementSection';
import { apiFetch, currentUser as loadUser } from '@/lib/session';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

interface AdminOverviewData {
  admin: AuthUser;
  fleets: AuthUser[];
  vehicles: LicensedVehicle[];
}

export default function AdminDashboardPage() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [actorPermissions, setActorPermissions] = useState<PermissionKey[]>([]);
  const [tab, setTab] = useState<'map' | 'users' | 'trackers'>('map');
  const [ready, setReady] = useState(false);
  const [banner, setBanner] = useState<{ text: string; isError: boolean } | null>(null);

  const loadData = useCallback(async () => {
    const user = await loadUser();
    setCurrentUser(user);
    if (!user || (user.role !== 'admin' && user.role !== 'root')) {
      setReady(true);
      return;
    }

    try {
      const [ovRes, usersRes] = await Promise.all([
        apiFetch(`${API_BASE}/v1/admin/overview`, {}),
        apiFetch(`${API_BASE}/v1/users`, {}),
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
    const id = window.location.hash.slice(1);
    if (id === 'users' || id === 'trackers') setTab(id);
    loadData();
  }, [loadData]);

  const t = (_k: string, fallback: string) => fallback;

  if (!ready) return <LoadingWorkspace />;

  if (!currentUser || (currentUser.role !== 'admin' && currentUser.role !== 'root')) {
    return (
      <div className="gy-ui-shell min-h-screen bg-canvas flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-surface border border-line rounded-2xl p-7 text-center space-y-4">
          <h1 className="font-display text-2xl font-bold text-ink">Admin Access Required</h1>
          <p className="text-sm text-subtle">
            Log in with an Admin account to manage your sub-users and vehicle licenses.
          </p>
          <Link
            href="/login"
            className="inline-block px-5 py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold"
          >
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  const adminLicense = data?.admin.license ?? currentUser.license;

  return (
    <FleetWorkspace
      user={currentUser}
      vehicles={data?.vehicles ?? []}
      users={data?.fleets}
      active={tab}
      onModule={(id) => {
        setTab(id);
        setBanner(null);
      }}
      showMap={tab === 'map'}
      overview={
        data && (
          <OverviewSection
            owner={data.admin}
            admins={[]}
            fleets={data.fleets}
            vehicles={data.vehicles}
            t={t}
            onNavigate={(id) => {
              if (id === 'users' || id === 'trackers') {
                setTab(id);
                window.scrollTo(0, 0);
              }
            }}
          />
        )
      }
    >
      {banner && <Toast notice={banner} dismiss={() => setBanner(null)} />}

      {tab === 'users' && (
        <UserManagementSection
          vehicles={data?.vehicles}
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
    </FleetWorkspace>
  );
}
