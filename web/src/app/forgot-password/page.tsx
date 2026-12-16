'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Eye, EyeOff } from 'lucide-react';
import { AccountLayout } from '@/components/AccountLayout';
import { apiFetch } from '@/lib/session';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState('');
  const [verification, setVerification] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const res = await apiFetch(`${API_BASE}/v1/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, verification, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not reset password.');
        return;
      }
      setSuccess('Password updated. You can now log in with your new password.');
      setNewPassword('');
    } catch {
      setError('Cannot reach server. Make sure the backend is running on port 4000.');
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 text-sm text-ink rounded-xl border border-line outline-none bg-surface transition-[border-color,box-shadow] focus:border-primary focus:ring-3 focus:ring-[var(--ring)]';

  return (
    <AccountLayout>
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-ink">Reset password</h1>
        <p className="text-sm text-subtle">
          Confirm your account username or mobile number along with your fleet or owner name.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
          {error}
        </div>
      )}
      {success && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium space-y-2">
          <p>{success}</p>
          <Link href="/login" className="inline-block font-bold text-primary hover:underline">
            Return to Log in →
          </Link>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="identifier" className="block text-xs font-semibold text-ink">
            Username or Mobile Number
          </label>
          <input
            id="identifier"
            type="text"
            required
            placeholder="e.g. agra_fleet or 9870962636"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="verification" className="block text-xs font-semibold text-ink">
            Fleet Name or Saved Mobile
          </label>
          <input
            id="verification"
            type="text"
            required
            placeholder="e.g. Agra Logistics"
            value={verification}
            onChange={(e) => setVerification(e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="newPassword" className="block text-xs font-semibold text-ink">
            New Password
          </label>
          <div className="relative">
            <input
              id="newPassword"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              placeholder="Minimum 6 characters"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className={`${inputClass} pr-12`}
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
          {loading ? 'Updating password...' : 'Update password'}
        </button>
      </form>

      <div className="pt-2 border-t border-line text-center text-xs text-subtle">
        Remembered it?{' '}
        <Link href="/login" className="font-semibold text-primary hover:underline">
          Back to Log in
        </Link>
      </div>
    </AccountLayout>
  );
}
