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
import { IconManagerSection } from './IconManagerSection';
import { SettingsPageSection } from './SettingsPageSection';
import { RouteReport } from './RouteReport';
import { HistorySection } from './HistorySection';
import { Toast } from './ui/Feedback';

interface FleetWorkspaceProps {
  user: AuthUser | null;
  vehicles: LicensedVehicle[];
  users?: AuthUser[];
  active?: 'map' | 'users' | 'trackers' | 'icons' | 'settings' | 'reports' | 'history';
  onModule?: (id: 'map' | 'users' | 'trackers' | 'icons' | 'settings' | 'reports' | 'history') => void;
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
  const [notice, setNotice] = useState<{ text: string; isError: boolean } | null>(null);
  const [view, setView] = useState('home');
  const [historyVehicleId, setHistoryVehicleId] = useState<string>('');
  useEffect(() => {
    const sync = () => {
      const hash = location.hash.slice(1);
      setView(hash === 'live' ? 'home' : hash || 'home');
      const vParam = new URLSearchParams(location.search).get('vehicle');
      if (vParam) setHistoryVehicleId(vParam);
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  const registryOnly = view === 'trackers' && !onModule;
  const iconsOnly = view === 'icons' && !onModule;
  const settingsOnly = view === 'settings' && !onModule;
  const reportsOnly = view === 'reports' && !onModule;
  const historyOnly = view === 'history' && !onModule;
  const summary = view === 'overview' && !!onModule;
  function navigate(id: string) {
    if (id === 'map') id = 'home';
    if (
      !onModule &&
      user?.role !== 'fleet' &&
      ['users', 'trackers', 'overview', 'languages', 'icons', 'settings', 'reports', 'history'].includes(id)
    ) {
      router.push('/' + user?.role + location.search + '#' + id);
      return;
    }
    if (id === 'languages') {
      router.push('/root#languages');
      return;
    }
    onModule?.(
      id === 'users' ||
        id === 'trackers' ||
        id === 'icons' ||
        id === 'settings' ||
        id === 'reports' ||
        id === 'history'
        ? id
        : 'map'
    );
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
              : iconsOnly
              ? 'Icon manager'
              : settingsOnly
              ? 'Settings'
              : reportsOnly
              ? 'Reports'
              : historyOnly || active === 'history'
              ? 'Tracker history'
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
        {notice && <Toast notice={notice} dismiss={() => setNotice(null)} />}
        {!user && (
          <Link href="/login" className="text-orange-400">
            Log in to see your trackers
          </Link>
        )}
        {user && showMap && !registryOnly && !iconsOnly && !settingsOnly && !reportsOnly && !historyOnly && !summary && (
          <LiveFleetMap
            registry={vehicles}
            canReadHistory={user.role === 'root' || user.permissions.includes('HISTORY_PLAYBACK')}
            speedUnit={prefs.unit === 'mph' ? 'mph' : 'kmh'}
            liveOnly={user.role === 'admin'}
            onOpenHistory={(vehicleId) => {
              setHistoryVehicleId(vehicleId);
              const url = new URL(location.href);
              url.searchParams.set('vehicle', vehicleId);
              url.hash = 'history';
              history.replaceState(null, '', url);
              navigate('history');
            }}
          />
        )}

        {user && iconsOnly && (
          <IconManagerSection
            vehicles={vehicles}
            onMessage={(text, isError = false) => setNotice({ text, isError })}
          />
        )}
        {user && settingsOnly && (
          <SettingsPageSection
            user={user}
            onMessage={(text, isError = false) => setNotice({ text, isError })}
          />
        )}
        {user && reportsOnly && (
          <div className="bg-surface border border-line rounded-2xl p-5">
            <RouteReport vehicles={vehicles} report />
          </div>
        )}
        {user && historyOnly && (
          <HistorySection
            vehicles={vehicles}
            initialVehicleId={historyVehicleId}
            onMessage={(text, isError = false) => setNotice({ text, isError })}
          />
        )}
        {summary && overview}
        {(onModule || (registryOnly && !iconsOnly && !settingsOnly && !reportsOnly && !historyOnly) || !user) && children}
      </main>
    </div>
  );
}
