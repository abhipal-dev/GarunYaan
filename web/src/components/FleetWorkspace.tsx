'use client';

import { AppsButton, type Launcher } from './root/AppLauncherModal';
import { ThemeToggle, usePreferences } from './Preferences';
import { useRef, useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PortalRail } from './PortalRail';
import type { AuthUser, LicensedVehicle } from '@shared/types';
import { clearSession } from '@/lib/session';
import LiveFleetMap from './LiveFleetMap';

interface FleetWorkspaceProps {
  user: AuthUser | null;
  vehicles: LicensedVehicle[];
  users?: AuthUser[];
  active?: 'map' | 'users' | 'trackers';
  onModule?: (id: 'map' | 'users' | 'trackers') => void;
  showMap?: boolean;
  children: ReactNode;
  overview?: ReactNode;
}

export function FleetWorkspace({
  user,
  users,
  vehicles,
  active = 'map',
  onModule,
  showMap = true,
  children,
  overview,
}: FleetWorkspaceProps) {
  const launcher = useRef<Launcher>(null);
  const router = useRouter();
  const { prefs } = usePreferences();

  const [view, setView] = useState('home');
  useEffect(() => {
    const sync = () => {
      const hash = location.hash.slice(1);
      setView(hash === 'live' ? 'home' : hash || 'home');
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  const registryOnly = view === 'trackers' && !onModule;
  const summary = view === 'overview' && !!onModule;
  function navigate(id: string) {
    if (id === 'map') id = 'home';
    if (
      !onModule &&
      user?.role !== 'fleet' &&
      ['users', 'trackers', 'overview', 'languages'].includes(id)
    ) {
      router.push('/' + user?.role + '#' + id);
      return;
    }
    if (id === 'languages') {
      router.push('/root#languages');
      return;
    }
    onModule?.(id === 'users' || id === 'trackers' ? id : 'map');
    setView(id);
    const hash = id;
    history.replaceState(null, '', location.pathname + '#' + hash);
    if (['phone', 'preview'].includes(view) || ['phone', 'preview'].includes(id))
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    window.scrollTo(0, 0);
  }
  const hour = new Date().getHours();
  const handleLogout = () => {
    clearSession();
    router.push('/login');
  };

  return (
    <div className="portal dispatch gy-ui-shell min-h-screen text-ink">
      {user && (
        <PortalRail
          user={user}
          active={!showMap ? active : view === 'home' ? 'map' : view}
          go={(id) => launcher.current?.open(id)}
        />
      )}
      <header className="portal-head">
        <div>
          <small>
            {new Date().toLocaleDateString(undefined, {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
              year: 'numeric',
            })}
          </small>
          <h1>
            {registryOnly
              ? 'Tracker management'
              : summary
              ? 'Account overview'
              : view === 'preview'
              ? 'Fleet preview'
              : view === 'phone'
              ? 'Phone demo'
              : 'Good ' +
                (hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening') +
                ', ' +
                (user?.fullName.split(' ')[0] || user?.username || 'there')}
          </h1>
        </div>
        <div className="dispatch-actions flex flex-wrap items-center gap-2 text-xs font-semibold">
          {user && (
            <AppsButton
              launcherRef={launcher}
              user={user}
              active={
                summary
                  ? 'overview'
                  : registryOnly
                  ? 'trackers'
                  : view === 'phone' || view === 'preview'
                  ? view
                  : active
              }
              users={users}
              vehicles={vehicles}
              onSelect={navigate}
            />
          )}
          {user && !onModule && user.role !== 'fleet' && <Link href={'/' + user.role}>Console</Link>}
          <ThemeToggle />

          {user ? (
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              Sign out
            </button>
          ) : (
            <Link
              href="/login"
              className="px-3 py-1.5 rounded-lg bg-primary hover:brightness-95 text-on-primary"
            >
              Log in
            </Link>
          )}
        </div>
      </header>

      <main className="w-full max-w-[1600px] mx-auto px-4 py-2 sm:px-6 space-y-3">
        {!user && (
          <Link href="/login" className="text-orange-400">
            Log in to see your trackers
          </Link>
        )}
        {user && showMap && !registryOnly && !summary && (
          <LiveFleetMap
            registry={vehicles}
            canReadHistory={user.role === 'root' || user.permissions.includes('HISTORY_PLAYBACK')}
            speedUnit={prefs.unit === 'mph' ? 'mph' : 'kmh'}
            liveOnly={user.role === 'admin'}
          />
        )}

        {summary && overview}
        {(onModule || registryOnly || !user) && children}
      </main>
    </div>
  );
}
