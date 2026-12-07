'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BrandLogo } from '@/components/BrandLogo';
import { saveSession } from '@/lib/session';
import type { AuthResponse } from '@shared/types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to sign in');
        return;
      }

      const auth = data as AuthResponse;
      saveSession(auth.token, auth.user);

      if (auth.user.role === 'root') {
        router.push('/root');
      } else if (auth.user.role === 'admin') {
        router.push('/admin');
      } else {
        router.push('/fleet');
      }
    } catch {
      setError('Cannot reach server. Make sure the backend is running on port 4000.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f8fd] flex flex-col justify-between p-4 sm:p-6">
      <div className="max-w-md w-full mx-auto pt-8 sm:pt-14 space-y-6">
        <div className="text-center">
          <Link href="/">
            <BrandLogo />
          </Link>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-bold text-[#102c4a]">Log in to GarunYaan</h1>
            <p className="text-sm text-slate-600">
              Sign in with either your 10-digit mobile number or your username.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="identifier" className="block text-xs font-semibold text-slate-700">
                Mobile Number or Username
              </label>
              <input
                id="identifier"
                type="text"
                required
                placeholder="e.g. 9870962636 or root / agra_fleet"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm text-[#102c4a] rounded-xl border border-slate-300 focus:border-[#FF7A00] outline-none bg-white"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className="block text-xs font-semibold text-slate-700">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm text-[#102c4a] rounded-xl border border-slate-300 focus:border-[#FF7A00] outline-none bg-white"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-[#FF7A00] hover:bg-[#EA580C] disabled:opacity-60 text-white text-sm font-bold transition-colors cursor-pointer"
            >
              {loading ? 'Signing in...' : 'Log in'}
            </button>
          </form>

          {/* Local Sandbox Quick-Test Credentials */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] text-slate-600 space-y-1">
            <div className="font-bold text-[#102c4a] uppercase tracking-wider">Local Role Logins</div>
            <div>
              <span className="font-semibold">Root:</span> <code className="text-[#1467e8]">root</code> or{' '}
              <code>9870962636</code> / <code>root1234</code>
            </div>
            <div>
              <span className="font-semibold">Admin:</span> <code className="text-[#1467e8]">admin_agra</code> or{' '}
              <code>9870960001</code> / <code>admin1234</code>
            </div>
            <div>
              <span className="font-semibold">Fleet:</span> <code className="text-[#1467e8]">agra_fleet</code> or{' '}
              <code>9870960002</code> / <code>demo1234</code>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 text-center text-xs text-slate-600">
            New operator?{' '}
            <Link href="/signup" className="font-semibold text-[#EA580C] hover:underline">
              Create a free fleet account
            </Link>
          </div>
        </div>
      </div>

      <footer className="text-center text-xs text-slate-500 pt-8">
        <Link href="/privacy" className="hover:text-[#0B1633]">Privacy Policy</Link>
      </footer>
    </div>
  );
}
