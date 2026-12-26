'use client';
import { LoadingWorkspace, Toast } from '@/components/ui/Feedback';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronDown, LogOut, ShieldCheck, Globe } from 'lucide-react';
import LiveFleetMap from '@/components/LiveFleetMap';
import { ThemeToggle, usePreferences } from '@/components/Preferences';
import { AppsButton, type Launcher } from '@/components/root/AppLauncherModal';
import { PortalRail } from '@/components/PortalRail';
import { OverviewSection, type ConsoleSection } from '@/components/root/OverviewSection';
import { UserManagementSection } from '@/components/root/UserManagementSection';
import { TrackersManagementSection } from '@/components/root/TrackersManagementSection';
import { LanguageEditorSection } from '@/components/root/LanguageEditorSection';
import { IconManagerSection } from '@/components/IconManagerSection';
import { SettingsPageSection } from '@/components/SettingsPageSection';
import { RouteReport } from '@/components/RouteReport';
import { HistorySection } from '@/components/HistorySection';
import { API_BASE, apiFetch, currentUser as loadUser, clearSession } from '@/lib/session';
import { ALL_PERMISSIONS } from '@shared/permissions';
import type { AuthUser, LicensedVehicle, SupportedLanguage, TranslationEntry } from '@shared/types';

interface RootOverviewData {
  admins: AuthUser[];
  fleets: AuthUser[];
  vehicles: LicensedVehicle[];
}

export default function RootDashboardPage() {
  const launcher = useRef<Launcher>(null);
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  // Active section (default landing page: overview)
  const initialAction = useRef('');
  const [section, setSection] = useState<ConsoleSection | 'map'>('overview');
  const [historyVehicleId, setHistoryVehicleId] = useState('');
  useEffect(() => {
    const sync = () => {
      const id = window.location.hash.slice(1);
      if (id === 'home' || id === 'live') setSection('map');
      if (
        id === 'users' ||
        id === 'trackers' ||
        id === 'languages' ||
        id === 'icons' ||
        id === 'settings' ||
        id === 'reports' ||
        id === 'history'
      ) {
        setSection(id);
      }
      const vParam = new URLSearchParams(window.location.search).get('vehicle');
      if (vParam) setHistoryVehicleId(vParam);
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  useEffect(() => {
    initialAction.current = '';
  }, [section]);
  const [profileOpen, setProfileOpen] = useState(false);

  const profileRef = useRef<HTMLDivElement>(null);

  const { prefs, update } = usePreferences();
  const lang: SupportedLanguage =
    prefs.language === 'ar' || prefs.language === 'hi' ? prefs.language : 'en';
  const [translations, setTranslations] = useState<TranslationEntry[]>([]);
  const [data, setData] = useState<RootOverviewData>({
    admins: [],
    fleets: [],
    vehicles: [],
  });
  const [banner, setBanner] = useState<{ text: string; isError: boolean } | null>(null);

  const showMessage = (text: string, isError = false) => {
    setBanner({ text, isError });
  };

  // Resolve static key (e.g. SAVE -> Save / حفظ / सहेजें)
  const t = useCallback(
    (key: string, fallback: string) => {
      const entry = translations.find((item) => item.key === key);
      if (!entry) return fallback;
      return entry[lang] || entry.en || fallback;
    },
    [translations, lang]
  );

  const loadConsoleData = useCallback(async () => {
    const user = await loadUser();
    setCurrentUser(user);

    try {
      const i18nRes = await apiFetch(`${API_BASE}/v1/i18n`);
      if (i18nRes.ok) {
        const i18nJson = await i18nRes.json();
        setTranslations(i18nJson.entries || []);
      }

      if (user && user.role === 'root') {
        const res = await apiFetch(`${API_BASE}/v1/root/overview`, {});
        const json = await res.json();
        if (!res.ok) {
          setBanner({ text: json.error || 'Unable to load Root overview.', isError: true });
        } else {
          setData({
            admins: json.admins || [],
            fleets: json.fleets || [],
            vehicles: json.vehicles || [],
          });
        }
      }
    } catch {
      setBanner({ text: 'Cannot reach backend server on port 4000.', isError: true });
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    loadConsoleData();
  }, [loadConsoleData]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleLogout = () => {
    clearSession();
    router.push('/login');
  };

  function navigate(next: ConsoleSection | 'map', action?: string) {
    initialAction.current = action || '';
    setSection(next);
    setBanner(null);
    history.replaceState(null, '', location.pathname + '#' + (next === 'map' ? 'home' : next));
    window.scrollTo(0, 0);
  }
  const sectionLabels: Record<ConsoleSection | 'map', string> = {
    map: 'Home',
    overview: 'Platform',
    users: t('USER_MANAGEMENT', 'User Management'),
    trackers: t('TRACKERS_MANAGEMENT', 'Trackers Management'),
    languages: t('LANGUAGE_EDITOR', 'Language Editor'),
    icons: 'Icon Manager',
    settings: 'Settings',
    reports: 'Reports',
    history: 'History',
  };

  if (!ready) return <LoadingWorkspace />;

  if (!currentUser || currentUser.role !== 'root') {
    return (
      <div className="gy-ui-shell min-h-screen bg-canvas flex flex-col items-center justify-center p-6">
        <div className="max-w-md w-full bg-surface border border-line rounded-2xl p-7 shadow-sm text-center space-y-5">
          <div className="mx-auto w-12 h-12 rounded-xl bg-tint text-primary flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-bold text-ink">Root Access Required</h1>
            <p className="text-sm text-subtle">
              {currentUser
                ? `Signed in as @${currentUser.username} (${currentUser.role}). Switch to Root to open this console.`
                : 'Log in with your Root username to open Overview, User Management, Trackers, and Language Editor.'}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
            <Link
              href="/login"
              className="px-5 py-2.5 rounded-xl bg-primary hover:brightness-95 text-on-primary text-sm font-semibold"
            >
              {t('LOGIN', 'Log In')}
            </Link>
            {currentUser && (
              <button
                type="button"
                onClick={handleLogout}
                className="px-5 py-2.5 rounded-xl border border-line text-ink hover:bg-canvas text-sm font-semibold cursor-pointer"
              >
                Switch Account
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const initials = currentUser.fullName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      dir={lang === 'ar' ? 'rtl' : undefined}
      lang={lang}
      className="portal dispatch gy-ui-shell min-h-screen bg-canvas text-ink flex flex-col"
    >
      <PortalRail user={currentUser} t={t} active={section} go={(id) => launcher.current?.open(id)} />
      <header className="appbar sticky top-0 z-30 bg-linear-to-r from-[#06142f] to-[#102d52] text-white border-b border-white/10 shadow-sm">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 min-h-16 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2 items-center text-sm text-subtle">
            GarunYaan / <span>{sectionLabels[section]}</span>
          </div>
          {/* Right: Language Selector, 9-Dot Launcher Button, Crisp Account Menu */}
          <div className="flex items-center gap-1 sm:gap-2.5 text-xs font-semibold shrink-0">
            {/* Language Dropdown */}
            <div className="flex items-center gap-1.5 bg-white/10 hover:bg-white/15 border border-white/15 rounded-xl px-2.5 py-1.5">
              <Globe className="hidden sm:block w-3.5 h-3.5 text-sky-300 shrink-0" />
              <select
                aria-label="Language"
                value={lang}
                onChange={(e) => update({ language: e.target.value })}
                className="w-16 sm:w-auto bg-transparent text-white text-xs font-semibold outline-none cursor-pointer"
              >
                <option value="en" className="text-ink">
                  English
                </option>
                <option value="ar" className="text-ink">
                  العربية
                </option>
                <option value="hi" className="text-ink">
                  हिन्दी
                </option>
              </select>
            </div>

            <ThemeToggle />
            <AppsButton
              launcherRef={launcher}
              users={[...data.admins, ...data.fleets]}
              vehicles={data.vehicles}
              user={currentUser}
              active={section}
              t={t}
              onSelect={(id) => {
                if (id !== 'phone' && id !== 'preview') navigate(id);
              }}
            />

            {/* Profile Pill & Properly Sized Popover */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                aria-label="Account menu"
                onClick={() => setProfileOpen((o) => !o)}
                className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-white transition-colors cursor-pointer"
              >
                <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#FF7A00] to-[#EA580C] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {initials || 'GY'}
                </span>
                <span className="hidden md:inline text-xs font-semibold whitespace-nowrap">
                  {currentUser.username}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-300" />
              </button>

              {profileOpen && (
                <div
                  style={{ zIndex: 80, minWidth: '230px' }}
                  className="absolute right-0 mt-2 w-60 rounded-2xl bg-surface text-ink shadow-2xl border border-line p-2 text-xs whitespace-nowrap space-y-1"
                >
                  <div className="px-3 py-2.5 border-b border-line">
                    <div className="font-bold text-sm text-ink">{currentUser.fullName}</div>
                    <div className="text-subtle mt-0.5">
                      @{currentUser.username} · {currentUser.country} ({currentUser.role})
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-rose-50 text-rose-700 font-semibold cursor-pointer text-start"
                  >
                    <LogOut className="w-4 h-4 shrink-0" />
                    <span>{t('LOGOUT', 'Sign Out')}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content — Full Width & Height */}
      <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 py-6 flex flex-col gap-4 min-h-0">
        {banner && <Toast notice={banner} dismiss={() => setBanner(null)} />}

        {section === 'map' && (
          <LiveFleetMap
            registry={data.vehicles}
            liveOnly
            canReadHistory
            speedUnit={prefs.unit === 'mph' ? 'mph' : 'kmh'}
            onOpenHistory={(vehicleId) => {
              setHistoryVehicleId(vehicleId);
              navigate('history');
            }}
          />
        )}
        {section === 'overview' && (
          <OverviewSection
            admins={data.admins}
            fleets={data.fleets}
            vehicles={data.vehicles}
            translations={translations}
            onNavigate={navigate}
            t={t}
          />
        )}

        {section === 'users' && (
          <UserManagementSection
            initialAction={initialAction.current}
            vehicles={data?.vehicles}
            actorRole={currentUser.role}
            actorPermissions={currentUser.permissions || ALL_PERMISSIONS}
            actorLicense={currentUser.license}
            users={[...data.admins, ...data.fleets]}
            onRefresh={loadConsoleData}
            onMessage={showMessage}
            t={t}
          />
        )}

        {section === 'trackers' && (
          <TrackersManagementSection
            initialAction={initialAction.current}
            fleets={data.fleets}
            vehicles={data.vehicles}
            onRefresh={loadConsoleData}
            onMessage={showMessage}
            t={t}
          />
        )}

        {section === 'languages' && (
          <LanguageEditorSection
            entries={translations}
            onSaved={(updated) => setTranslations(updated)}
            onMessage={showMessage}
            t={t}
          />
        )}

        {section === 'icons' && (
          <IconManagerSection
            vehicles={data.vehicles}
            onRefreshVehicles={loadConsoleData}
            onMessage={showMessage}
          />
        )}

        {section === 'settings' && (
          <SettingsPageSection
            user={currentUser}
            onUserUpdated={(updated) => setCurrentUser(updated)}
            onMessage={showMessage}
          />
        )}

        {section === 'reports' && (
          <div className="bg-surface border border-line rounded-2xl p-5">
            <RouteReport vehicles={data.vehicles} report />
          </div>
        )}

        {section === 'history' && (
          <HistorySection
            vehicles={data.vehicles}
            initialVehicleId={historyVehicleId}
            onMessage={showMessage}
          />
        )}
      </main>
    </div>
  );
}
