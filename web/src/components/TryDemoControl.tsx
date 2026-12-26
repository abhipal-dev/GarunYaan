'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Navigation } from 'lucide-react';
import { API_BASE } from '@/lib/session';

let statusPromise: Promise<boolean> | null = null;
let statusAt = 0;

export function loadDemoEnabled(): Promise<boolean> {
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
  subtitle = 'Explore the live simulated Fleet Preview without signing up. Create a free account when ready for full access.',
}: {
  variant?: 'card' | 'hero' | 'header';
  subtitle?: string;
  onError?: (message: string) => void;
}) {
  const [enabled, setEnabled] = useState(false);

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

  if (variant === 'header') {
    return (
      <Link href="/fleet#preview" className="login-link">
        Try preview
      </Link>
    );
  }

  if (variant === 'hero') {
    return (
      <Link href="/fleet#preview" className="quiet">
        <Navigation size={15} />
        Fleet preview
      </Link>
    );
  }

  return (
    <div className="rounded-xl border border-line bg-canvas p-4 flex flex-col gap-2.5">
      <div>
        <p className="text-xs font-bold text-ink">Just exploring GarunYaan?</p>
        <p className="text-xs text-subtle">{subtitle}</p>
      </div>
      <Link
        href="/fleet#preview"
        className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-primary/30 bg-surface hover:border-primary text-primary text-xs font-bold transition-colors"
      >
        <Navigation size={14} />
        Try Fleet Preview
      </Link>
    </div>
  );
}
