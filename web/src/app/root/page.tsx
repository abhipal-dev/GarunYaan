'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ChevronDown,
  LayoutDashboard,
  Users,
  Truck,
  Languages,
  MapPin,
  LogOut,
  ShieldCheck,
  Check,
  Globe,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { OverviewSection, type ConsoleSection } from '@/components/root/OverviewSection';
import { UserManagementSection } from '@/components/root/UserManagementSection';
import { TrackersManagementSection } from '@/components/root/TrackersManagementSection';
import { LanguageEditorSection } from '@/components/root/LanguageEditorSection';
import { clearSession, getStoredToken, getStoredUser } from '@/lib/session';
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

  // Active component selected from the dropdown menu (default: overview)
  const [section, setSection] = useState<ConsoleSection>('overview');
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Live language preview (English, Arabic, Hindi) loaded from server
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

  // Helper to resolve static key like "SAVE" -> "Save" / "حفظ" / "सहेजें"
  const t = useCallback(
    (key: string, fallback: string) => {
      const found = translations.find((item) => item.key === key);
      if (!found) return fallback;
      return found[lang] || found.en || fallback;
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

  // Close dropdown menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    clearSession();
    router.push('/login');
  };

  const menuItems: {
    id: ConsoleSection;
    label: string;
    desc: string;
    Icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'overview',
      label: t('OVERVIEW', 'Overview'),
      desc: 'Platform totals & hierarchy',
      Icon: LayoutDashboard,
    },
    {
      id: 'users',
      label: t('USER_MANAGEMENT', 'User Management'),
      desc: 'Admins, fleets & license quotas',
      Icon: Users,
    },
    {
      id: 'trackers',
      label: t('TRACKERS_MANAGEMENT', 'Trackers Management'),
      desc: 'Vehicles, drivers & pairing codes',
      Icon: Truck,
    },
    {
      id: 'languages',
      label: t('LANGUAGE_EDITOR', 'Language Editor'),
      desc: 'English, Arabic & Hindi static keys',
      Icon: Languages,
    },
  ];

  const activeItem = menuItems.find((m) => m.id === section) ?? menuItems[0];
  const ActiveIcon = activeItem.Icon;

  if (!ready) {
    return (
      <div className="min-h-screen bg-[#f4f8fd] flex items-center justify-center text-sm text-slate-600">
        Loading Root Console...
      </div>
    );
  }

  if (!currentUser || currentUser.role !== 'root') {
    return (
      <div className="min-h-screen bg-[#f4f8fd] flex flex-col items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-7 shadow-sm text-center space-y-5">
          <div className="mx-auto w-12 h-12 rounded-xl bg-blue-50 text-[#1467e8] flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-bold text-[#102c4a]">Root Access Required</h1>
            <p className="text-sm text-slate-600">
              {currentUser
                ? `Signed in as @${currentUser.username} (${currentUser.role}). Sign in as Root to access the console.`
                : 'Sign in with your Root username to open Overview, User Management, Trackers, and Language Editor.'}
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

  return (
    <div
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      className="min-h-screen bg-[#f4f8fd] text-[#102c4a] flex flex-col"
    >
      {/* Top Navbar with Component Dropdown Menu */}
      <header className="sticky top-0 z-30 bg-[#061a31] text-white border-b border-white/10">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <Link href="/">
              <BrandLogo dark />
            </Link>

            {/* Interactive Component Switcher Dropdown */}
            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs sm:text-sm font-semibold text-white transition-colors cursor-pointer"
              >
                <ActiveIcon className="w-4 h-4 text-[#FF9E44]" />
                <span>{activeItem.label}</span>
                <ChevronDown
                  className={`w-4 h-4 text-slate-300 transition-transform ${menuOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {menuOpen && (
                <div className="absolute left-0 mt-2 w-72 rounded-2xl bg-white text-[#102c4a] shadow-2xl border border-slate-200 p-2 space-y-1 z-50">
                  {menuItems.map((item) => {
                    const Icon = item.Icon;
                    const selected = item.id === section;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setSection(item.id);
                          setMenuOpen(false);
                          setBanner(null);
                        }}
                        className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                          selected
                            ? 'bg-blue-50 text-[#1467e8]'
                            : 'hover:bg-slate-50 text-[#102c4a]'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <Icon
                            className={`w-4 h-4 mt-0.5 shrink-0 ${
                              selected ? 'text-[#1467e8]' : 'text-slate-500'
                            }`}
                          />
                          <div>
                            <div className="text-sm font-bold leading-tight">{item.label}</div>
                            <div className="text-[11px] text-slate-500 mt-0.5">{item.desc}</div>
                          </div>
                        </div>
                        {selected && <Check className="w-4 h-4 text-[#1467e8] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-xs font-semibold">
            {/* Live Language Switcher (English, Arabic, Hindi) */}
            <div className="hidden sm:flex items-center gap-1 bg-white/10 border border-white/15 rounded-lg px-2 py-1">
              <Globe className="w-3.5 h-3.5 text-sky-300" />
              <select
                aria-label="Preview Language"
                value={lang}
                onChange={(e) => setLang(e.target.value as SupportedLanguage)}
                className="bg-transparent text-white text-xs font-semibold outline-none cursor-pointer"
              >
                <option value="en" className="text-[#102c4a]">English</option>
                <option value="ar" className="text-[#102c4a]">العربية (Arabic)</option>
                <option value="hi" className="text-[#102c4a]">हिन्दी (Hindi)</option>
              </select>
            </div>

            <Link
              href="/fleet"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
            >
              <MapPin className="w-3.5 h-3.5 text-[#FF9E44]" />
              <span className="hidden md:inline">{t('LIVE_MAP', 'Live Map')}</span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/20 text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t('LOGOUT', 'Sign Out')}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Active Section */}
      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-8 py-7 space-y-5">
        {/* Page Heading */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#102c4a]">
              {activeItem.label}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">{activeItem.desc}</p>
          </div>

          <div className="text-xs text-slate-500">
            Signed in as <strong className="text-[#102c4a]">@{currentUser.username}</strong>
          </div>
        </div>

        {/* Status Message */}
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

        {/* Selected Component */}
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
            admins={data.admins}
            fleets={data.fleets}
            onRefresh={loadConsoleData}
            onMessage={showMessage}
            t={t}
          />
        )}

        {section === 'trackers' && (
          <TrackersManagementSection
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
      </main>
    </div>
  );
}
