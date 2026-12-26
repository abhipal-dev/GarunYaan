'use client';

import React, { useRef, useState, useEffect } from 'react';
import { RouteReport } from '../RouteReport';
import {
  Smartphone,
  Play,
  Route,
  ChartColumn,
  LayoutGrid,
  Search,
  Settings as Gear,
  X,
  Star,
  Shapes,
} from 'lucide-react';
import { usePreferences } from '../Preferences';
import type { AuthUser, LicensedVehicle } from '@shared/types';
import type { ConsoleSection } from './OverviewSection';

export type ModuleId = ConsoleSection | 'phone' | 'preview' | 'map' | 'settings' | 'history' | 'reports';
interface LauncherAppItem {
  id: ModuleId;
  label: string;
  icon:
    | 'phone'
    | 'preview'
    | 'home'
    | 'users'
    | 'trackers'
    | 'languages'
    | 'icons'
    | 'map'
    | 'settings'
    | 'history'
    | 'reports';
}

interface AppsProps {
  user: AuthUser;
  active: ModuleId;
  launcherRef: React.Ref<Launcher>;
  onSelect: (id: ConsoleSection | 'map' | 'phone' | 'preview') => void;
  users?: AuthUser[];
  vehicles?: LicensedVehicle[];
  t?: (key: string, fallback: string) => string;
}

function LauncherSpotIcon({ type }: { type: LauncherAppItem['icon'] }) {
  switch (type) {
    case 'phone':
      return <Smartphone className="size-10 text-primary" />;
    case 'preview':
      return <Play className="size-10 text-primary" />;
    case 'reports':
      return <ChartColumn className="size-10 text-emerald-500" />;
    case 'history':
      return <Route className="size-10 text-orange-500" />;
    case 'settings':
      return <Gear className="size-10 text-primary" aria-hidden="true" />;
    case 'icons':
      return <Shapes className="size-10 text-primary" aria-hidden="true" />;
    case 'home':
      return (
        <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
          <path
            d="M8 23L24 9l16 14"
            fill="none"
            stroke="#EA580C"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M13 21v17h22V21L24 12z" fill="#38BDF8" />
          <rect x="20" y="27" width="8" height="11" rx="1.5" fill="#1E3A8A" />
          <circle cx="24" cy="21" r="2.2" fill="#FEF08A" />
        </svg>
      );
    case 'users':
      return (
        <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
          <circle cx="24" cy="15" r="7" fill="#0EA5E9" />
          <path d="M11 39c0-6.8 5.8-12 13-12s13 5.2 13 12z" fill="#EC4899" />
          <path d="M24 27c5 0 9.4 2.5 11.6 6.4L24 39V27z" fill="#FACC15" />
        </svg>
      );
    case 'trackers':
      return (
        <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
          <rect x="11" y="7" width="26" height="34" rx="4" fill="#1D4ED8" />
          <circle cx="24" cy="22" r="7" fill="#FFFFFF" />
          <circle cx="24" cy="22" r="3" fill="#FF7A00" />
          <rect x="16" y="33" width="16" height="3" rx="1.5" fill="#93C5FD" />
        </svg>
      );
    case 'languages':
      return (
        <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
          <circle cx="24" cy="24" r="17" fill="#E2E8F0" />
          <path d="M24 7a17 17 0 0 1 0 34V7z" fill="#0284C7" />
          <text x="11" y="29" fontSize="14" fontWeight="800" fill="#1E293B">
            A
          </text>
          <text x="26" y="29" fontSize="13" fontWeight="700" fill="#FFFFFF">
            अ
          </text>
        </svg>
      );
    case 'map':
      return (
        <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
          <rect
            x="7"
            y="10"
            width="34"
            height="28"
            rx="4"
            fill="#DCFCE7"
            stroke="#16A34A"
            strokeWidth="1.8"
          />
          <path
            d="M12 31l9-9 6 5 9-10"
            fill="none"
            stroke="#1467E8"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="36" cy="17" r="3.5" fill="#FF7A00" />
        </svg>
      );
  }
}

export type Launcher = { open: (id: ModuleId) => void };
export function workspaceModules(
  user: AuthUser,
  t: NonNullable<AppsProps['t']> = (_, fallback) => fallback
) {
  const root = user.role === 'root';
  const apps: LauncherAppItem[] = [
    { id: 'map', label: 'Home', icon: 'home' },
    {
      id: 'users',
      label: user.role === 'fleet' ? 'My account' : t('USER_MANAGEMENT', 'User Management'),
      icon: 'users',
    },
    { id: 'trackers', label: t('TRACKERS_MANAGEMENT', 'Tracker Management'), icon: 'trackers' },
    { id: 'icons', label: 'Icon Manager', icon: 'icons' },
    { id: 'settings', label: 'Settings', icon: 'settings' },
  ];
  if (root || user.permissions.includes('HISTORY_PLAYBACK'))
    apps.splice(3, 0, { id: 'history', label: 'History', icon: 'history' });
  if (root || user.permissions.includes('REPORTS_TRIPS'))
    apps.splice(3, 0, { id: 'reports', label: 'Reports', icon: 'reports' });
  if (root) {
    apps.push({ id: 'overview', label: 'Platform', icon: 'map' });
    apps.splice(4, 0, {
      id: 'languages',
      label: t('LANGUAGE_EDITOR', 'Language Editor'),
      icon: 'languages',
    });
  }
  if (user.role === 'admin') apps.push({ id: 'overview', label: 'Account summary', icon: 'reports' });

  if (user.role === 'fleet')
    apps.push(
      { id: 'phone', label: 'Phone demo', icon: 'phone' },
      { id: 'preview', label: 'Fleet preview', icon: 'preview' }
    );
  return apps;
}
export function AppsButton({
  launcherRef,
  user,
  active,
  onSelect,
  users = [],
  vehicles = [],
  t = (_, text) => text,
}: AppsProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState('');
  const [panel, setPanel] = useState<'apps' | 'settings' | 'account' | 'history' | 'reports'>('apps');
  const { prefs, update } = usePreferences();
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === 'k' &&
        !document.querySelector('dialog[open],[aria-modal=true]')
      ) {
        e.preventDefault();
        setPanel('apps');
        setQuery('');
        dialog.current?.showModal();
        dialog.current?.querySelector('input')?.focus();
      }
    }
    document.addEventListener('keydown', shortcut);
    return () => document.removeEventListener('keydown', shortcut);
  }, []);
  const root = user.role === 'root';
  const unpaired = vehicles.filter((v) => v.status === 'active' && !v.paired).length;
  const renewals = users.filter(
    (u) =>
      u.expiresAt &&
      Date.parse(u.expiresAt) > Date.now() &&
      Date.parse(u.expiresAt) <= Date.now() + 14 * 86400000
  ).length;
  const apps = workspaceModules(user, t);
  const matches = apps.filter((app) => app.label.toLowerCase().includes(query.trim().toLowerCase()));

  const term = query.trim().toLowerCase();
  const accounts = term
    ? users
        .filter((u) => [u.fullName, u.username, u.fleetName].join(' ').toLowerCase().includes(term))
        .slice(0, 5)
    : [];
  const records = term
    ? vehicles
        .filter((v) =>
          [v.registrationNumber, v.vehicleLabel, v.vehicleId].join(' ').toLowerCase().includes(term)
        )
        .slice(0, 5)
    : [];
  React.useImperativeHandle(launcherRef, () => ({
    open(id) {
      if (!apps.some((app) => app.id === id)) return;
      setQuery('');
      choose(id);
    },
  }));
  function choose(id: ModuleId) {
    update({ recent: [id, ...prefs.recent.filter((x) => x !== id)].slice(0, 3) });
    if (id === 'users' && user.role === 'fleet') {
      setPanel('account');
      if (!dialog.current?.open) dialog.current?.showModal();
      return;
    }
    dialog.current?.close();
    onSelect(id);
  }

  return (
    <>
      {(root || user.permissions.includes('REPORTS_TRIPS')) && (
        <button
          className="report-shortcut"
          title="Reports"
          aria-label="Reports"
          onClick={() => {
            choose('reports');
          }}
        >
          <ChartColumn size={17} />
        </button>
      )}
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          setQuery('');
          setPanel('apps');

          dialog.current?.showModal();
          dialog.current?.querySelector('input')?.focus();
        }}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-primary hover:brightness-95 text-xs font-semibold text-on-primary cursor-pointer"
      >
        <LayoutGrid className="size-4" aria-hidden="true" /> Apps
      </button>
      <button
        className="hidden xl:flex items-center gap-3 rounded-lg bg-white/10 px-3 py-2"
        onClick={() => {
          setPanel('apps');
          setQuery('');
          dialog.current?.showModal();
          dialog.current?.querySelector('input')?.focus();
        }}
      >
        <Search size={14} />
        Search <kbd>Ctrl K</kbd>
      </button>
      <dialog
        ref={dialog}
        aria-label="Workspace modules"
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current?.close();
        }}
        className="m-auto w-[calc(100%_-_2rem)] max-w-2xl max-h-[90dvh] rounded-2xl bg-surface text-ink shadow-2xl backdrop:bg-slate-950/50 backdrop:backdrop-blur-sm"
      >
        <div className="p-5 sm:p-6 space-y-5 text-start">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">
              {panel === 'apps'
                ? 'Workspace modules'
                : panel === 'settings'
                ? 'Settings'
                : panel === 'history'
                ? 'Route history'
                : panel === 'reports'
                ? 'Tracker report'
                : 'User Management'}
            </h2>
            <button
              type="button"
              aria-label="Close Apps"
              onClick={() => dialog.current?.close()}
              className="p-2 rounded-lg hover:bg-elevated cursor-pointer"
            >
              <X className="size-5" />
            </button>
          </div>
          {panel === 'apps' ? (
            <>
              <label className="workspace-search">
                <Search className="size-4 text-subtle" />
                <input
                  type="search"
                  aria-label="Search apps"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && matches.length === 1 && !accounts.length && !records.length)
                      choose(matches[0].id);
                  }}
                  placeholder="Search apps, trackers or accounts"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  className="flex-1 min-w-0 text-sm font-normal outline-none"
                />
              </label>
              {!term && (prefs.favorites.length > 0 || prefs.recent.length > 0) && (
                <div className="flex flex-wrap gap-2 text-xs">
                  {[
                    ...prefs.favorites,
                    ...prefs.recent.filter((id) => !prefs.favorites.includes(id)),
                  ].map((id) => {
                    const app = apps.find((a) => a.id === id);
                    return (
                      app && (
                        <button key={id} className="chip" onClick={() => choose(app.id)}>
                          {prefs.favorites.includes(id) ? '★' : 'Recent ·'} {app.label}
                        </button>
                      )
                    );
                  })}
                </div>
              )}
              {!term && !!(unpaired || renewals) && (
                <div className="flex gap-2 flex-wrap text-xs">
                  {!!unpaired && (
                    <button className="chip" onClick={() => choose('trackers')}>
                      {unpaired} awaiting phone pairing →
                    </button>
                  )}
                  {!!renewals && (
                    <button className="chip" onClick={() => choose('users')}>
                      {renewals} expiring within 14 days →
                    </button>
                  )}
                </div>
              )}
              {accounts.map((u) => (
                <a
                  className="search-hit"
                  key={u.id}
                  href={'/' + user.role + '?account=' + encodeURIComponent(u.id) + '#users'}
                >
                  {u.fullName} · @{u.username}
                </a>
              ))}
              {records.map((v) => (
                <a
                  className="search-hit"
                  key={v.vehicleId}
                  href={'/fleet?vehicle=' + encodeURIComponent(v.vehicleId) + '#live'}
                >
                  {v.registrationNumber} · {v.vehicleLabel}
                </a>
              ))}
              <div
                className={
                  apps.length === 6
                    ? 'grid grid-cols-2 sm:grid-cols-3 gap-3'
                    : 'grid grid-cols-2 sm:grid-cols-4 gap-3'
                }
              >
                {matches.map((item) => (
                  <div className="relative flex" key={item.id}>
                    <button
                      type="button"
                      aria-label={item.label}
                      onClick={() => choose(item.id)}
                      aria-current={active === item.id ? 'page' : undefined}
                      className="w-full flex flex-col gap-3 items-center justify-center rounded-xl border border-line px-2 py-5 hover:bg-canvas aria-[current=page]:bg-tint  cursor-pointer"
                    >
                      <LauncherSpotIcon type={item.icon} />
                      <span className="text-sm font-semibold">{item.label}</span>
                      <span className="text-xs text-subtle font-normal">
                        {
                          {
                            overview: root ? 'Platform activity' : 'License usage',
                            map: 'Find a tracker',
                            phone: 'Simulate a phone',
                            preview: 'Explore sample data',
                            trackers: 'Trackers & phones',
                            users: user.role === 'fleet' ? 'Your account' : 'Access & licenses',
                            history: 'Stored GPS fixes',
                            reports: 'Route distance',
                            languages: 'Translations',
                            icons: 'Trackers & landmarks',
                            settings: 'Workspace preferences',
                          }[item.id]
                        }
                      </span>
                    </button>
                    <button
                      className="absolute top-1 end-1 p-1.5 ink"
                      aria-label={'Favorite ' + item.label}
                      aria-pressed={prefs.favorites.includes(item.id)}
                      onClick={() =>
                        update({
                          favorites: prefs.favorites.includes(item.id)
                            ? prefs.favorites.filter((id) => id !== item.id)
                            : [...prefs.favorites, item.id],
                        })
                      }
                    >
                      <Star
                        size={15}
                        fill={prefs.favorites.includes(item.id) ? 'currentColor' : 'none'}
                      />
                    </button>
                  </div>
                ))}
                {!accounts.length && !records.length && !matches.length && (
                  <p className="col-span-full py-6 text-center text-sm">No matching apps</p>
                )}
              </div>
            </>
          ) : (
            <>
              {panel === 'account' && (
                <div className="bg-canvas rounded-xl p-4 text-sm">
                  <strong>
                    {user.fullName} (@{user.username})
                  </strong>
                  <p className="font-normal text-subtle mt-1">
                    {user.fleetName} &middot; {user.role}
                  </p>
                </div>
              )}
              {panel === 'reports' || panel === 'history' ? (
                <RouteReport vehicles={vehicles} report={panel === 'reports'} />
              ) : (
                <div className="space-y-2 text-sm font-normal">
                  <p>Account status &middot; {user.status}</p>
                  <p>
                    Tracker licenses &middot; {user.license.usedVehicles} / {user.license.maxVehicles}
                  </p>
                  <p>Contact your administrator to change account access.</p>
                </div>
              )}
              <button
                type="button"
                className="text-primary cursor-pointer"
                onClick={() => setPanel('apps')}
              >
                Back to Apps
              </button>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
