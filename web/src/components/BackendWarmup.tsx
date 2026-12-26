'use client';

import { useEffect } from 'react';
import { API_BASE } from '@/lib/session';

/**
 * Quietly pings /v1/health when a visitor lands on the homepage or login screen
 * so Render Free starts waking up before credentials are submitted.
 */
export function BackendWarmup() {
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_BASE}/v1/health`, { cache: 'no-store', signal: controller.signal }).catch(() => {});
    return () => controller.abort();
  }, []);
  return null;
}
