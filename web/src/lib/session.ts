import { activateAccount, preferenceId } from './preferences';
import type { AuthUser } from '@shared/types';

export const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export async function apiFetch(url: string, init?: RequestInit) {
  const res = await fetch(url, { ...init, credentials: 'include', cache: 'no-store' });
  if (res.status === 401 && !url.endsWith('/auth/login')) window.location.replace('/login');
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
    const response = await apiFetch(API_BASE + '/v1/auth/me');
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
