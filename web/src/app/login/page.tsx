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
  const [phone, setPhone] = useState('');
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
        body: JSON.stringify({ phone, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to sign in');
        return;
      }

      const auth = data as AuthResponse;
      saveSession(auth.token, auth.user);
      router.push('/fleet');
    } catch {
      setError('Cannot reach server. Make sure the backend is running on port 4000.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between p-4 sm:p-6">
      <div className="max-w-md w-full mx-auto pt-8 sm:pt-14 space-y-6">
        <div className="text-center">
          <Link href="/">
            <BrandLogo />
          </Link>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-[#0B1633]">Log in to your account</h1>
            <p className="text-sm text-slate-600">
              Enter your registered mobile number and password.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="phone" className="block text-xs font-semibold text-slate-700">
                Mobile Number
              </label>
              <div className="flex rounded-lg border border-slate-300 overflow-hidden focus-within:border-[#FF7A00]">
                <span className="px-3 py-2.5 bg-slate-50 border-r border-slate-300 text-sm text-slate-600 font-medium">
                  +91
                </span>
                <input
                  id="phone"
                  type="tel"
                  inputMode="numeric"
                  required
                  placeholder="9870962636"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="flex-1 px-3 py-2.5 text-sm text-[#0B1633] outline-none bg-white"
                />
              </div>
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
                className="w-full px-3 py-2.5 text-sm text-[#0B1633] rounded-lg border border-slate-300 focus:border-[#FF7A00] outline-none bg-white"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-[#FF7A00] hover:bg-[#EA580C] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {loading ? 'Signing in...' : 'Log in'}
            </button>
          </form>

          <div className="pt-2 border-t border-slate-100 text-center text-xs text-slate-600">
            New to GarunYaan?{' '}
            <Link href="/signup" className="font-semibold text-[#EA580C] hover:underline">
              Create a free account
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
