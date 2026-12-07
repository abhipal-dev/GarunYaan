'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import LiveFleetMap from '@/components/LiveFleetMap';
import { BrandLogo } from '@/components/BrandLogo';
import { clearSession, getStoredUser } from '@/lib/session';
import type { AuthUser } from '@shared/types';

export default function FleetPortalPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    setUser(getStoredUser());
  }, []);

  const handleLogout = () => {
    clearSession();
    setUser(null);
    router.push('/login');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-950 px-6 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/">
            <BrandLogo dark />
          </Link>
          <span className="text-xs text-slate-400">
            {user ? `${user.fleetName} (${user.fullName})` : 'Live Fleet Demo'}
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs font-semibold">
          <Link href="/" className="text-slate-300 hover:text-white">
            Home
          </Link>
          {user ? (
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              Sign out
            </button>
          ) : (
            <Link
              href="/login"
              className="px-3 py-1.5 rounded-lg bg-[#FF7A00] hover:bg-[#EA580C] text-white"
            >
              Log in
            </Link>
          )}
        </div>
      </header>

      <main className="w-full max-w-[1600px] mx-auto p-4 sm:p-6">
        <LiveFleetMap />
      </main>
    </div>
  );
}
