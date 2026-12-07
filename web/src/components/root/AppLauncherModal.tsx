'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { ConsoleSection } from './OverviewSection';

export interface LauncherAppItem {
  id: string;
  label: string;
  section?: ConsoleSection;
  href?: string;
  icon: 'home' | 'users' | 'trackers' | 'languages' | 'map' | 'drivers' | 'licensing' | 'settings';
}

interface AppLauncherModalProps {
  open: boolean;
  activeSection: ConsoleSection;
  onClose: () => void;
  onSelectSection: (section: ConsoleSection) => void;
  onOpenExternal: (href: string) => void;
  t: (key: string, fallback: string) => string;
}

function LauncherSpotIcon({ type }: { type: LauncherAppItem['icon'] }) {
  switch (type) {
    case 'home':
      return (
        <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
          <path d="M8 23L24 9l16 14" fill="none" stroke="#EA580C" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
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
          <text x="11" y="29" fontSize="14" fontWeight="800" fill="#1E293B">A</text>
          <text x="26" y="29" fontSize="13" fontWeight="700" fill="#FFFFFF">अ</text>
        </svg>
      );
    case 'map':
      return (
        <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
          <rect x="7" y="10" width="34" height="28" rx="4" fill="#DCFCE7" stroke="#16A34A" strokeWidth="1.8" />
          <path d="M12 31l9-9 6 5 9-10" fill="none" stroke="#1467E8" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="36" cy="17" r="3.5" fill="#FF7A00" />
        </svg>
      );
    case 'drivers':
      return (
        <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
          <path d="M15 14h18l-2-5H17z" fill="#CA8A04" />
          <circle cx="24" cy="20" r="6.5" fill="#FDBA74" />
          <path d="M13 39c0-5.8 4.9-10.5 11-10.5s11 4.7 11 10.5z" fill="#334155" />
          <path d="M22 29l2 7 2-7z" fill="#FF7A00" />
        </svg>
      );
    case 'licensing':
      return (
        <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
          <rect x="10" y="8" width="22" height="28" rx="3" fill="#EFF6FF" stroke="#334155" strokeWidth="1.8" />
          <path d="M15 16h12M15 22h12M15 28h8" stroke="#64748B" strokeWidth="2" strokeLinecap="round" />
          <circle cx="33" cy="33" r="8" fill="#16A34A" />
          <path d="M29.5 33l2.5 2.5 4.5-4.5" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'settings':
      return (
        <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
          <circle cx="24" cy="24" r="13" fill="none" stroke="#1467E8" strokeWidth="6" strokeDasharray="7 4" />
          <circle cx="24" cy="24" r="6" fill="#FFFFFF" stroke="#FF7A00" strokeWidth="3" />
        </svg>
      );
  }
}

export function AppLauncherModal({
  open,
  activeSection,
  onClose,
  onSelectSection,
  onOpenExternal,
  t,
}: AppLauncherModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const timer = setTimeout(() => inputRef.current?.focus(), 40);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const apps: LauncherAppItem[] = [
    { id: 'home', label: t('OVERVIEW', 'Overview'), section: 'overview', icon: 'home' },
    { id: 'users', label: t('USER_MANAGEMENT', 'User Management'), section: 'users', icon: 'users' },
    { id: 'trackers', label: t('TRACKERS_MANAGEMENT', 'Trackers'), section: 'trackers', icon: 'trackers' },
    { id: 'languages', label: t('LANGUAGE_EDITOR', 'Language Editor'), section: 'languages', icon: 'languages' },
    { id: 'live-map', label: t('LIVE_MAP', 'Live Fleet Map'), href: '/fleet', icon: 'map' },
    { id: 'drivers', label: 'Drivers & Pairing', section: 'trackers', icon: 'drivers' },
    { id: 'licensing', label: t('LICENSING', 'Licenses & Quotas'), section: 'users', icon: 'licensing' },
    { id: 'admin-portal', label: 'Admin Portal', href: '/admin', icon: 'settings' },
  ];

  const visibleApps = apps.filter((item) =>
    item.label.toLowerCase().includes(query.trim().toLowerCase())
  );

  const handleItemClick = (item: LauncherAppItem) => {
    if (item.href) {
      onOpenExternal(item.href);
    } else if (item.section) {
      onSelectSection(item.section);
    }
    onClose();
  };

  return (
    <div
      onClick={onClose}
      style={{ zIndex: 9999 }}
      className="gy-ui-shell fixed inset-0 bg-slate-950/45 backdrop-blur-md flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
      >
        {/* Top Close Row */}
        <div className="px-6 pt-5 pb-2 flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Workspace Modules
          </span>
          <button
            type="button"
            aria-label="Close module menu"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* App Icon Grid */}
        <div className="px-6 py-5 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          {visibleApps.length === 0 && (
            <div className="col-span-full py-10 text-center text-sm text-slate-500">
              No modules match &ldquo;{query}&rdquo;
            </div>
          )}
          {visibleApps.map((item) => {
            const isSelected = item.section === activeSection && (item.id === 'home' || item.id === 'users' || item.id === 'trackers' || item.id === 'languages');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleItemClick(item)}
                className={`group p-4 rounded-xl border text-center flex flex-col items-center gap-2.5 transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-blue-50/70 border-blue-200 shadow-sm'
                    : 'bg-white border-transparent hover:bg-slate-50 hover:border-slate-200 hover:-translate-y-0.5'
                }`}
              >
                <div className="transition-transform group-hover:scale-105">
                  <LauncherSpotIcon type={item.icon} />
                </div>
                <span className="text-xs sm:text-sm font-medium text-[#102c4a] leading-snug">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Bottom Search Input Bar — Flex layout avoids icon-over-text alignment bugs */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200">
          <div className="max-w-sm mx-auto flex items-center gap-2.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white focus-within:border-[#1467e8] shadow-xs">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type here to search..."
              className="w-full text-sm text-[#102c4a] outline-none bg-transparent placeholder:text-slate-400"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
