'use client';
import { loginPath } from '@/lib/preferences';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AccountLayout } from '@/components/AccountLayout';
import { TryDemoControl } from '@/components/TryDemoControl';
import { Eye, EyeOff } from 'lucide-react';
import { CountryPhoneField } from '@/components/CountryPhoneField';
import { API_BASE, apiFetch } from '@/lib/session';
import type { AuthResponse } from '@shared/types';

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [fleetName, setFleetName] = useState('');
  const [username, setUsername] = useState('');
  const [country, setCountry] = useState('IN');
  const [phone, setPhone] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const payload: Record<string, string> = {
        fullName,
        fleetName,
        username,
        country,
        phone,
        password,
      };

      const res = await apiFetch(`${API_BASE}/v1/auth/signup`, {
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
      router.replace(loginPath(auth.user));
    } catch {
      setError('Cannot reach server. Make sure the backend is running on port 4000.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AccountLayout signup>
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-ink">Create your fleet account</h1>
        <p className="text-sm text-subtle">
          Start with one vehicle. You can pair the phone after signup.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="fullName" className="block text-xs font-semibold text-ink">
            Your Name
          </label>
          <input
            id="fullName"
            type="text"
            required
            placeholder="e.g. Rajesh Sharma"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm text-ink rounded-xl border border-line outline-none bg-surface transition-[border-color,box-shadow] focus:border-primary focus:ring-3 focus:ring-[var(--ring)]"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="fleetName" className="block text-xs font-semibold text-ink">
            Fleet or Business Name
          </label>
          <input
            id="fleetName"
            type="text"
            required
            placeholder="e.g. Sharma Transport"
            value={fleetName}
            onChange={(e) => setFleetName(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm text-ink rounded-xl border border-line outline-none bg-surface transition-[border-color,box-shadow] focus:border-primary focus:ring-3 focus:ring-[var(--ring)]"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="username" className="block text-xs font-semibold text-ink">
            Username
          </label>
          <input
            id="username"
            type="text"
            required
            placeholder="e.g. sharma_transport"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm text-ink rounded-xl border border-line outline-none bg-surface transition-[border-color,box-shadow] focus:border-primary focus:ring-3 focus:ring-[var(--ring)]"
          />
        </div>

        <CountryPhoneField
          country={country}
          onCountryChange={setCountry}
          phone={phone}
          onPhoneChange={setPhone}
        />

        <div className="space-y-1.5">
          <label htmlFor="password" className="block text-xs font-semibold text-ink">
            Password
          </label>
          <div className="relative">
            <input
              id="password"
              autoComplete="new-password"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              placeholder="Minimum 6 characters"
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
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-xl shadow-sm bg-primary hover:brightness-95 disabled:opacity-60 text-on-primary text-sm font-bold transition-colors cursor-pointer"
        >
          {loading ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <TryDemoControl
        variant="card"
        subtitle="Want to explore first? Open Agra Logistics live fleet with no registration."
        onError={setError}
      />

      <div className="pt-2 border-t border-line text-center text-xs text-subtle">
        Already have an account?{' '}
        <Link href="/login" className="font-semibold text-primary hover:underline">
          Log in
        </Link>
      </div>
    </AccountLayout>
  );
}
