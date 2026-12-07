'use client';

import React from 'react';
import {
  ShieldCheck,
  Users,
  Truck,
  Languages,
  ArrowRight,
  Layers,
} from 'lucide-react';
import type { AuthUser, LicensedVehicle, TranslationEntry } from '@shared/types';

export type ConsoleSection = 'overview' | 'users' | 'trackers' | 'languages';

interface OverviewSectionProps {
  admins: AuthUser[];
  fleets: AuthUser[];
  vehicles: LicensedVehicle[];
  translations: TranslationEntry[];
  onNavigate: (section: ConsoleSection) => void;
  t: (key: string, fallback: string) => string;
}

export function OverviewSection({
  admins,
  fleets,
  vehicles,
  translations,
  onNavigate,
  t,
}: OverviewSectionProps) {
  const activeVehicles = vehicles.filter((v) => v.status === 'active').length;
  const totalLicensedSlots = fleets.reduce((sum, f) => sum + f.license.maxVehicles, 0);

  return (
    <div className="space-y-6">
      {/* Interactive Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('users')}
          className="text-left bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:border-[#1467e8] hover:-translate-y-0.5 transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Admins</span>
            <ShieldCheck className="w-4 h-4 text-[#1467e8]" />
          </div>
          <div className="font-display text-3xl font-bold text-[#102c4a] mt-2">{admins.length}</div>
          <div className="text-xs text-[#1467e8] font-medium mt-2 inline-flex items-center gap-1">
            <span>Manage admins &amp; quotas</span>
            <ArrowRight className="w-3 h-3" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('users')}
          className="text-left bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:border-[#1467e8] hover:-translate-y-0.5 transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Fleet Users</span>
            <Users className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-display text-3xl font-bold text-[#102c4a] mt-2">{fleets.length}</div>
          <div className="text-xs text-emerald-700 font-medium mt-2 inline-flex items-center gap-1">
            <span>View customer fleets</span>
            <ArrowRight className="w-3 h-3" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('trackers')}
          className="text-left bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:border-[#FF7A00] hover:-translate-y-0.5 transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Trackers Active</span>
            <Truck className="w-4 h-4 text-[#FF7A00]" />
          </div>
          <div className="font-display text-3xl font-bold text-[#102c4a] mt-2">
            {activeVehicles} <span className="text-base font-normal text-slate-400">/ {totalLicensedSlots}</span>
          </div>
          <div className="text-xs text-[#EA580C] font-medium mt-2 inline-flex items-center gap-1">
            <span>Open {t('TRACKERS_MANAGEMENT', 'Trackers Management')}</span>
            <ArrowRight className="w-3 h-3" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('languages')}
          className="text-left bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:border-[#1467e8] hover:-translate-y-0.5 transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Language Keys</span>
            <Languages className="w-4 h-4 text-[#1467e8]" />
          </div>
          <div className="font-display text-3xl font-bold text-[#102c4a] mt-2">
            {translations.length}
          </div>
          <div className="text-xs text-slate-600 font-medium mt-2">
            English · العربية · हिन्दी
          </div>
        </button>
      </div>

      {/* Platform Hierarchy & Quick Activity Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#1467e8]" />
            <h2 className="font-display text-lg font-bold text-[#102c4a]">
              Licensing &amp; Account Structure
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs sm:text-sm">
            <div className="p-4 rounded-xl bg-[#f7fafe] border border-slate-200/80 space-y-1">
              <div className="font-bold text-[#1467e8]">1. Root (Owner)</div>
              <p className="text-slate-600">
                Creates Admins, sets how many users each Admin can create, and assigns their vehicle pool.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#f7fafe] border border-slate-200/80 space-y-1">
              <div className="font-bold text-[#102c4a]">2. Admin (Partner)</div>
              <p className="text-slate-600">
                Creates customer User/Fleet accounts up to their allotted user count and vehicle pool.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#f7fafe] border border-slate-200/80 space-y-1">
              <div className="font-bold text-emerald-700">3. User / Fleet</div>
              <p className="text-slate-600">
                Each user owns a fleet workspace and can only register vehicles up to their licensed cap.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#f7fafe] border border-slate-200/80 space-y-1">
              <div className="font-bold text-[#EA580C]">4. Vehicle Trackers</div>
              <p className="text-slate-600">
                Each licensed vehicle generates a 6-digit code to pair an Android driver phone cleanly.
              </p>
            </div>
          </div>
        </div>

        {/* Quick Shortcuts */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <h2 className="font-display text-lg font-bold text-[#102c4a]">Quick Actions</h2>
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => onNavigate('users')}
              className="w-full p-3.5 rounded-xl border border-slate-200 hover:border-[#1467e8] hover:bg-blue-50/40 flex items-center justify-between text-left transition-colors cursor-pointer"
            >
              <div>
                <div className="font-semibold text-sm text-[#102c4a]">
                  {t('USER_MANAGEMENT', 'User Management')}
                </div>
                <div className="text-xs text-slate-500">
                  Add Admins or Fleet Users and adjust license quotas
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#1467e8]" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('trackers')}
              className="w-full p-3.5 rounded-xl border border-slate-200 hover:border-[#FF7A00] hover:bg-orange-50/40 flex items-center justify-between text-left transition-colors cursor-pointer"
            >
              <div>
                <div className="font-semibold text-sm text-[#102c4a]">
                  {t('TRACKERS_MANAGEMENT', 'Trackers Management')}
                </div>
                <div className="text-xs text-slate-500">
                  Register vehicles, inspect 6-digit pairing codes, toggle status
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#FF7A00]" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('languages')}
              className="w-full p-3.5 rounded-xl border border-slate-200 hover:border-[#1467e8] hover:bg-blue-50/40 flex items-center justify-between text-left transition-colors cursor-pointer"
            >
              <div>
                <div className="font-semibold text-sm text-[#102c4a]">
                  {t('LANGUAGE_EDITOR', 'Language Editor')}
                </div>
                <div className="text-xs text-slate-500">
                  Edit static keys (SAVE, OVERVIEW...) across English, Arabic, and Hindi
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#1467e8]" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
