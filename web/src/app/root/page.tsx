'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ChevronDown,
  LayoutGrid,
  LogOut,
  MapPin,
  ShieldCheck,
  Globe,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { AppLauncherModal } from '@/components/root/AppLauncherModal';
import { OverviewSection, type ConsoleSection } from '@/components/root/OverviewSection';
import { UserManagementSection } from '@/components/root/UserManagementSection';
import { TrackersManagementSection } from '@/components/root/TrackersManagementSection';
import { LanguageEditorSection } from '@/components/root/LanguageEditorSection';
import { clearSession, getStoredToken, getStoredUser } from '@/lib/session';
import { ALL_PERMISSIONS } from '@shared/permissions';
import type {
  AuthUser,
  LicensedVehicle,
  SupportedLanguage,
  TranslationEntry,
} from '@shared/types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

interface RootOverviewData {
  admins: AuthUser[];
  fleets: AuthUser[];
  vehicles: LicensedVehicle[];
}

export default function RootDashboardPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  // Active section (default landing page: overview)
  const [section, setSection] = useState<ConsoleSection>('overview');
  const [launcherOpen, setLauncherOpen] = useState(false);
  const [quickDropdownOpen, setQuickDropdownOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const [lang, setLang] = useState<SupportedLanguage>('en');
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
    const token = getStoredToken();
    const user = getStoredUser();
    setCurrentUser(user);

    try {
      const i18nRes = await fetch(`${API_BASE}/v1/i18n`);
      if (i18nRes.ok) {
        const i18nJson = await i18nRes.json();
        setTranslations(i18nJson.entries || []);
      }

      if (token && user && user.role === 'root') {
        const res = await fetch(`${API_BASE}/v1/root/overview`, {
          headers: { Authorization: `Bearer ${token}` },
        });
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
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setQuickDropdownOpen(false);
      }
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

  const sectionLabels: Record<ConsoleSection, string> = {
    overview: t('OVERVIEW', 'Overview'),
    users: t('USER_MANAGEMENT', 'User Management'),
    trackers: t('TRACKERS_MANAGEMENT', 'Trackers Management'),
    languages: t('LANGUAGE_EDITOR', 'Language Editor'),
  };

  if (!ready) {
    return (
      <div className="gy-ui-shell min-h-screen bg-[#f2f5f9] flex items-center justify-center text-sm text-slate-600">
        Loading Root Console...
      </div>
    );
  }

  if (!currentUser || currentUser.role !== 'root') {
    return (
      <div className="gy-ui-shell min-h-screen bg-[#f2f5f9] flex flex-col items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-7 shadow-sm text-center space-y-5">
          <div className="mx-auto w-12 h-12 rounded-xl bg-blue-50 text-[#1467e8] flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-bold text-[#102c4a]">Root Access Required</h1>
            <p className="text-sm text-slate-600">
              {currentUser
                ? `Signed in as @${currentUser.username} (${currentUser.role}). Switch to Root to open this console.`
                : 'Log in with your Root username to open Overview, User Management, Trackers, and Language Editor.'}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
            <Link
              href="/login"
              className="px-5 py-2.5 rounded-xl bg-[#FF7A00] hover:bg-[#EA580C] text-white text-sm font-semibold"
            >
              {t('LOGIN', 'Log In')}
            </Link>
            {currentUser && (
              <button
                type="button"
                onClick={handleLogout}
                className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer"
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
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      className="gy-ui-shell min-h-screen bg-[#eff3f8] text-[#102c4a] flex flex-col"
    >
      {/* Clean Modern SaaS App Bar */}
      <header className="sticky top-0 z-30 bg-[#061a31] text-white border-b border-white/10 shadow-sm">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Left: Brand + Divider + Clean Module Dropdown + Inline Desktop Quick Switch */}
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <Link href="/" className="shrink-0">
              <BrandLogo dark />
            </Link>

            <span className="hidden sm:block h-6 w-px bg-white/15" />

            {/* Dropdown Selector */}
            <div ref={dropdownRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setQuickDropdownOpen((o) => !o)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white whitespace-nowrap transition-colors cursor-pointer"
              >
                <span>{sectionLabels[section]}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-300" />
              </button>

              {quickDropdownOpen && (
                <div
                  style={{ zIndex: 80 }}
                  className="absolute left-0 mt-2 w-60 rounded-xl bg-white text-[#102c4a] shadow-2xl border border-slate-200 py-1.5 text-xs font-semibold whitespace-nowrap"
                >
                  {(['overview', 'users', 'trackers', 'languages'] as ConsoleSection[]).map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setSection(id);
                        setQuickDropdownOpen(false);
                        setBanner(null);
                      }}
                      className={`w-full text-left px-4 py-2.5 transition-colors cursor-pointer ${
                        section === id ? 'bg-blue-50 text-[#1467e8]' : 'hover:bg-slate-50'
                      }`}
                    >
                      {sectionLabels[id]}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Language Selector, 9-Dot Launcher Button, Crisp Account Menu */}
          <div className="flex items-center gap-2.5 text-xs font-semibold shrink-0">
            {/* Language Dropdown */}
            <div className="flex items-center gap-1.5 bg-white/10 hover:bg-white/15 border border-white/15 rounded-xl px-2.5 py-1.5">
              <Globe className="w-3.5 h-3.5 text-sky-300 shrink-0" />
              <select
                aria-label="Language"
                value={lang}
                onChange={(e) => setLang(e.target.value as SupportedLanguage)}
                className="bg-transparent text-white text-xs font-semibold outline-none cursor-pointer"
              >
                <option value="en" className="text-[#102c4a]">English</option>
                <option value="ar" className="text-[#102c4a]">العربية</option>
                <option value="hi" className="text-[#102c4a]">हिन्दी</option>
              </select>
            </div>

            {/* 9-Dot Module Launcher Button */}
            <button
              type="button"
              aria-label="Open module launcher"
              onClick={() => setLauncherOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-[#1467e8] border border-white/15 text-white whitespace-nowrap transition-colors cursor-pointer"
            >
              <LayoutGrid className="w-4 h-4" />
              <span className="hidden md:inline">Modules</span>
            </button>

            {/* Profile Pill & Properly Sized Popover */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                aria-label="Account menu"
                onClick={() => setProfileOpen((o) => !o)}
                className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-white transition-colors cursor-pointer"
              >
                <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#FF7A00] to-[#EA580C] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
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
                  className="absolute right-0 mt-2 w-60 rounded-2xl bg-white text-[#102c4a] shadow-2xl border border-slate-200 p-2 text-xs whitespace-nowrap space-y-1"
                >
                  <div className="px-3 py-2.5 border-b border-slate-100">
                    <div className="font-bold text-sm text-[#102c4a]">{currentUser.fullName}</div>
                    <div className="text-slate-500 mt-0.5">
                      @{currentUser.username} · {currentUser.country} ({currentUser.role})
                    </div>
                  </div>
                  <Link
                    href="/fleet"
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-50 font-semibold text-[#102c4a]"
                  >
                    <MapPin className="w-4 h-4 text-[#FF7A00] shrink-0" />
                    <span>{t('LIVE_MAP', 'Live Map')}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-rose-50 text-rose-700 font-semibold cursor-pointer text-left"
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
      <main className="flex-1 w-full px-4 sm:px-5 py-4 flex flex-col gap-4 min-h-0">
        {banner && (
          <div
            className={`p-3.5 rounded-xl border text-xs sm:text-sm font-medium ${
              banner.isError
                ? 'bg-rose-50 border-rose-200 text-rose-700'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            {banner.text}
          </div>
        )}

        {section === 'overview' && (
          <OverviewSection
            admins={data.admins}
            fleets={data.fleets}
            vehicles={data.vehicles}
            translations={translations}
            onNavigate={(next) => {
              setSection(next);
              setBanner(null);
            }}
            t={t}
          />
        )}

        {section === 'users' && (
          <UserManagementSection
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
            fleets={[...data.admins, ...data.fleets]}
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
      </main>

      {/* Placed AFTER <main> with zIndex 9999 so background content never overlaps */}
      <AppLauncherModal
        open={launcherOpen}
        activeSection={section}
        onClose={() => setLauncherOpen(false)}
        onSelectSection={(next) => {
          setSection(next);
          setBanner(null);
        }}
        onOpenExternal={(href) => router.push(href)}
        t={t}
      />
    </div>
  );
}
