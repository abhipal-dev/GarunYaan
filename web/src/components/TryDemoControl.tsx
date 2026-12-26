'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Navigation } from 'lucide-react';
import { loginPath } from '@/lib/preferences';
import { API_BASE, apiFetch } from '@/lib/session';
import type { AuthResponse } from '@shared/types';

let statusPromise: Promise<boolean> | null = null;
let statusAt = 0;

function loadDemoEnabled(): Promise<boolean> {
  const now = Date.now();
  if (!statusPromise || now - statusAt > 1_000) {
    statusAt = now;
    statusPromise = fetch(`${API_BASE}/v1/auth/demo-status`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => Boolean(data?.enabled))
      .catch(() => false);
  }
  return statusPromise;
}

export function TryDemoControl({
  variant = 'card',
  subtitle = 'Open the live Agra Logistics fleet workspace with no registration.',
  onError,
}: {
  variant?: 'card' | 'hero' | 'header';
  subtitle?: string;
  onError?: (message: string) => void;
}) {
  const router = useRouter();
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    loadDemoEnabled().then((ok) => {
      if (active) setEnabled(ok);
    });
    return () => {
      active = false;
    };
  }, []);

  if (!enabled) return null;

  const launchDemo = async () => {
    onError?.('');
    setLoading(true);
    try {
      const res = await apiFetch(`${API_BASE}/v1/auth/demo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      const data = await res.json();
      if (!res.ok) {
        onError?.(data.error || 'Public demo is unavailable.');
        return;
      }
      const auth = data as AuthResponse;
      router.replace(loginPath(auth.user));
    } catch {
      onError?.('Unable to connect. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  if (variant === 'header') {
    return (
      <button
        type="button"
        disabled={loading}
        onClick={launchDemo}
        className="login-link cursor-pointer disabled:opacity-60"
      >
        {loading ? 'Opening...' : 'Try demo'}
      </button>
    );
  }

  if (variant === 'hero') {
    return (
      <button
        type="button"
        disabled={loading}
        onClick={launchDemo}
        className="quiet cursor-pointer disabled:opacity-60"
      >
        <Navigation size={15} />
        {loading ? 'Opening demo...' : 'Try Live Fleet'}
      </button>
    );
  }

  return (
    <div className="rounded-xl border border-line bg-canvas p-4 flex flex-col gap-2.5">
      <div>
        <p className="text-xs font-bold text-ink">Just exploring GarunYaan?</p>
        <p className="text-xs text-subtle">{subtitle}</p>
      </div>
      <button
        type="button"
        disabled={loading}
        onClick={launchDemo}
        className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-primary/30 bg-surface hover:border-primary text-primary text-xs font-bold transition-colors disabled:opacity-60 cursor-pointer"
      >
        <Navigation size={14} />
        {loading ? 'Opening demo fleet...' : 'Try Live Fleet Demo'}
      </button>
    </div>
  );
}
