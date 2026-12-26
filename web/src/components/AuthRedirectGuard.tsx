'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { loginPath } from '@/lib/preferences';
import { currentUser } from '@/lib/session';

export function AuthRedirectGuard() {
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    currentUser().then((user) => {
      if (!cancelled && user) {
        router.replace(loginPath(user));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [router]);

  return null;
}
