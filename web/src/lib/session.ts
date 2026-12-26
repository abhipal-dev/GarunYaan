import { activateAccount, preferenceId } from './preferences';
import type { AuthUser } from '@shared/types';

const configuredApi = process.env.NEXT_PUBLIC_API_URL;
export const API_BASE =
  configuredApi === 'same-origin'
    ? ''
    : (configuredApi || 'http://localhost:4000').replace(/\/$/, '');

export function wsBaseUrl(): string {
  const configuredWs = process.env.NEXT_PUBLIC_WS_URL || process.env.NEXT_PUBLIC_WS_HOST;
  if (configuredWs) {
    const clean = configuredWs.trim().replace(/\/$/, '');
    return clean.startsWith('http') || clean.startsWith('ws') ? clean : `https://${clean}`;
  }
  if (API_BASE) return API_BASE;
  return typeof window !== 'undefined' ? window.location.origin : '';
}

export async function apiFetch(url: string, init?: RequestInit) {
  const res = await fetch(url, { ...init, credentials: 'include', cache: 'no-store' });
  if (res.status === 401 && !url.includes('/v1/auth/') && window.location.hash !== '#preview') {
    window.location.replace('/login');
  }
  return res;
}

export async function currentUser(): Promise<AuthUser | null> {
  try {
    localStorage.removeItem('garunyaan_token');
    localStorage.removeItem('garunyaan_user');
  } catch {
    /* Cookie authentication works without local storage. */
  }
  try {
    const response = await fetch(API_BASE + '/v1/auth/me', {
      credentials: 'include',
      cache: 'no-store',
    });
    const user = response.ok ? (await response.json()).user : null;
    if (user && preferenceId() !== user.id) activateAccount(user.id, user.speedUnit);
    return user;
  } catch {
    return null;
  }
}

export function clearSession() {
  activateAccount('public');
  return apiFetch(API_BASE + '/v1/auth/logout', { method: 'POST', keepalive: true });
}
