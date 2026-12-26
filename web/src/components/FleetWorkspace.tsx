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
import { loadDemoEnabled } from './TryDemoControl';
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
  const [demoAllowed, setDemoAllowed] = useState<boolean | null>(null);
  useEffect(() => {
    if (user) return;
    let active = true;
    loadDemoEnabled().then((ok) => {
      if (active) setDemoAllowed(ok);
    });
    return () => {
      active = false;
    };
  }, [user]);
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

  const showGuestPreview = !user && view === 'preview' && demoAllowed === true;
  const hasRail = Boolean(user || showGuestPreview);

  return (
    <div
      className="portal dispatch gy-ui-shell min-h-screen text-ink"
      style={hasRail ? undefined : { paddingInlineStart: 0 }}
    >
      {hasRail && (
        <PortalRail
          user={user}
          guestPreview={showGuestPreview}
          active={!showMap ? active : view === 'home' ? 'map' : view}
          go={(id) => {
            if (user) {
              launcher.current?.open(id);
            } else {
              navigate(id);
            }
          }}
        />
      )}
      <header className="portal-head">
        <div>
          <small className="inline-flex items-center gap-2">
            <span>
              {new Date().toLocaleDateString(undefined, {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })}
            </span>
            {showGuestPreview && (
              <span className="px-2 py-0.5 rounded-full bg-tint text-primary text-[11px] font-bold">
                Fleet Preview
              </span>
            )}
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
              : view === 'phone'
              ? 'Phone demo'
              : 'Good ' +
                (hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening') +
                ', ' +
                (user?.fullName.split(' ')[0] || user?.username || 'Guest')}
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
              className="px-3 py-1.5 rounded-lg border border-line bg-surface text-ink hover:border-primary cursor-pointer"
            >
              Sign out
            </button>
          ) : (
            <>
              <Link
                href="/login"
                className="px-3.5 py-2 rounded-xl border border-line bg-surface text-ink hover:border-primary"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="px-4 py-2 rounded-xl bg-primary hover:brightness-95 text-on-primary font-bold"
              >
                Create free account
              </Link>
            </>
          )}
        </div>
      </header>

      <main className="w-full max-w-[1600px] mx-auto px-4 py-2 sm:px-6 space-y-3">
        {notice && <Toast notice={notice} dismiss={() => setNotice(null)} />}
        {showGuestPreview && (
          <>
            <div className="rounded-2xl border border-line bg-surface px-4 py-3 sm:px-5 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full bg-tint text-primary text-[11px] font-bold uppercase tracking-wide">
                    Sample Fleet
                  </span>
                  <strong className="text-sm text-ink">
                    12 simulated vehicles with live route playback
                  </strong>
                </div>
                <p className="text-xs text-subtle">
                  Create a free account for full access: pair Android phones, view Trip History &amp;
                  Alerts, export Reports, and manage Trackers &amp; Icons.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/signup"
                  className="px-4 py-2 rounded-xl bg-primary hover:brightness-95 text-on-primary text-xs font-bold"
                >
                  Create free account
                </Link>
                <Link
                  href="/login"
                  className="px-3.5 py-2 rounded-xl border border-line bg-canvas hover:border-primary text-ink text-xs font-semibold"
                >
                  Log in
                </Link>
              </div>
            </div>
            <LiveFleetMap
              registry={[]}
              canReadHistory
              speedUnit={prefs.unit === 'mph' ? 'mph' : 'kmh'}
              publicPreview
            />
          </>
        )}
        {!user && view === 'preview' && demoAllowed === false && (
          <div className="bg-surface border border-line rounded-2xl p-7 max-w-lg mx-auto my-8 text-center space-y-4">
            <h2 className="text-lg font-bold text-ink">Fleet Preview is disabled</h2>
            <p className="text-xs text-subtle">
              The administrator has turned off public fleet preview. Log in or create a free account
              to track your own vehicles.
            </p>
            <div className="flex flex-wrap justify-center gap-2.5">
              <Link
                href="/signup"
                className="px-4 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold"
              >
                Create free account
              </Link>
              <Link
                href="/login"
                className="px-4 py-2.5 rounded-xl border border-line text-ink text-xs font-semibold"
              >
                Log in
              </Link>
            </div>
          </div>
        )}
        {!user && view !== 'preview' && (
          <div className="bg-surface border border-line rounded-2xl p-7 max-w-lg mx-auto my-8 text-center space-y-4">
            <h2 className="text-lg font-bold text-ink">Sign in to view your fleet</h2>
            <p className="text-xs text-subtle">
              Log in to track your registered vehicles, or create a free account to start pairing
              your first Android phone.
            </p>
            <div className="flex flex-wrap justify-center gap-2.5">
              <Link
                href="/login"
                className="px-4 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="px-4 py-2.5 rounded-xl border border-line text-ink text-xs font-semibold"
              >
                Create free account
              </Link>
              {demoAllowed && (
                <button
                  type="button"
                  onClick={() => navigate('preview')}
                  className="px-4 py-2.5 rounded-xl border border-primary/30 text-primary text-xs font-bold cursor-pointer"
                >
                  Open Fleet Preview
                </button>
              )}
            </div>
          </div>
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
        {(onModule || (registryOnly && !iconsOnly && !settingsOnly && !reportsOnly && !historyOnly)) && children}
      </main>
    </div>
  );
}
