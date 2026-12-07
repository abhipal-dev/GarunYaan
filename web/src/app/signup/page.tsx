'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BrandLogo } from '@/components/BrandLogo';
import { saveSession } from '@/lib/session';
import type { AuthResponse } from '@shared/types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [fleetName, setFleetName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const payload: Record<string, string> = { fullName, fleetName, phone, password };
      if (username.trim()) payload.username = username.trim();

      const res = await fetch(`${API_BASE}/v1/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to create account');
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
      <div className="max-w-md w-full mx-auto pt-8 sm:pt-12 space-y-6">
        <div className="text-center">
          <Link href="/">
            <BrandLogo />
          </Link>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-[#0B1633]">Create your fleet account</h1>
            <p className="text-sm text-slate-600">
              Includes 1 vehicle free. No GPS hardware required.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="fullName" className="block text-xs font-semibold text-slate-700">
                Your Name
              </label>
              <input
                id="fullName"
                type="text"
                required
                placeholder="e.g. Rajesh Sharma"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2.5 text-sm text-[#0B1633] rounded-lg border border-slate-300 focus:border-[#FF7A00] outline-none bg-white"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="fleetName" className="block text-xs font-semibold text-slate-700">
                Fleet or Business Name
              </label>
              <input
                id="fleetName"
                type="text"
                required
                placeholder="e.g. Sharma Transport"
                value={fleetName}
                onChange={(e) => setFleetName(e.target.value)}
                className="w-full px-3 py-2.5 text-sm text-[#0B1633] rounded-lg border border-slate-300 focus:border-[#FF7A00] outline-none bg-white"
              />
            </div>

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
                  placeholder="98XXXXXXXX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="flex-1 px-3 py-2.5 text-sm text-[#0B1633] outline-none bg-white"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="username" className="block text-xs font-semibold text-slate-700">
                Username <span className="text-slate-400 font-normal">(optional, used for login)</span>
              </label>
              <input
                id="username"
                type="text"
                placeholder="e.g. sharma_transport"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-3 py-2.5 text-sm text-[#0B1633] rounded-lg border border-slate-300 focus:border-[#FF7A00] outline-none bg-white"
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
                minLength={6}
                placeholder="Minimum 6 characters"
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
              {loading ? 'Creating account...' : 'Start Free Account'}
            </button>
          </form>

          <div className="pt-2 border-t border-slate-100 text-center text-xs text-slate-600">
            Already have an account?{' '}
            <Link href="/login" className="font-semibold text-[#EA580C] hover:underline">
              Log in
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
