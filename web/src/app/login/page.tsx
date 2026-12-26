'use client';
import { loginPath } from '@/lib/preferences';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AccountLayout } from '@/components/AccountLayout';
import { TryDemoControl } from '@/components/TryDemoControl';
import { Eye, EyeOff } from 'lucide-react';
import { API_BASE, apiFetch } from '@/lib/session';
import type { AuthResponse } from '@shared/types';

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [capsLock, setCapsLock] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await apiFetch(`${API_BASE}/v1/auth/login`, {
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
      router.replace(loginPath(auth.user));
    } catch {
      setError('Unable to connect. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AccountLayout>
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-ink">Welcome back</h1>
        <p className="text-sm text-subtle">Log in with your username or mobile number.</p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="identifier" className="block text-xs font-semibold text-ink">
            Username or Mobile Number
          </label>
          <input
            autoComplete="username"
            id="identifier"
            type="text"
            required
            placeholder="Enter username or mobile number"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm text-ink rounded-xl border border-line outline-none bg-surface transition-[border-color,box-shadow] focus:border-primary focus:ring-3 focus:ring-[var(--ring)]"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="password" className="block text-xs font-semibold text-ink">
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-semibold text-primary hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="password"
              onKeyDown={e => setCapsLock(e.getModifierState('CapsLock'))}
              onKeyUp={e => setCapsLock(e.getModifierState('CapsLock'))}
              onBlur={() => setCapsLock(false)}
              autoComplete="current-password"
              type={showPassword ? 'text' : 'password'}
              required
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pr-12 px-3.5 py-2.5 text-sm text-ink rounded-xl border border-line outline-none bg-surface transition-[border-color,box-shadow] focus:border-primary focus:ring-3 focus:ring-[var(--ring)]"
            />
            <button
              type="button"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-1 px-3 text-subtle hover:text-primary"
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
          {capsLock && <p role="status" className="text-xs font-semibold text-primary">Caps Lock is on</p>}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-xl shadow-sm bg-primary hover:brightness-95 disabled:opacity-60 text-on-primary text-sm font-bold transition-colors cursor-pointer"
        >
          {loading ? 'Signing in...' : 'Log in'}
        </button>
      </form>

      <TryDemoControl variant="card" onError={setError} />

      {process.env.NODE_ENV === 'development' && (
        <div className="rounded-xl bg-canvas p-4">
          <p className="text-xs font-semibold text-subtle mb-2">Explore a demo workspace</p>
          <div className="flex gap-2">
            {[
              ['Fleet', 'agra_fleet', 'demo1234'],
              ['Admin', 'admin_agra', 'admin1234'],
              ['Root', 'root', 'root1234'],
            ].map(([role, name, pass]) => (
              <button
                type="button"
                key={name}
                className="flex-1 rounded-lg bg-surface border border-line py-2 text-sm text-primary hover:border-primary"
                onClick={() => {
                  setIdentifier(name);
                  setPassword(pass);
                  setError('');
                }}
              >
                {role}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="pt-2 border-t border-line text-center text-xs text-subtle">
        New operator?{' '}
        <Link href="/signup" className="font-semibold text-primary hover:underline">
          Create a free fleet account
        </Link>
      </div>
    </AccountLayout>
  );
}
