'use client';

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import Link from 'next/link';

type CardIconKey = 'routes' | 'dispatch' | 'idle' | 'costs' | 'utilization' | 'compliance';

interface ActionItem {
  id: string;
  icon: CardIconKey;
  title: string;
  desc: string;
  highlight: string;
}

const ACTION_ITEMS: ActionItem[] = [
  {
    id: 'routes',
    icon: 'routes',
    title: 'Review Routes and Stops',
    desc: 'Maintain a reliable record of daily journeys and halts, inspect actual road geometry, and filter cell-tower jumps cleanly.',
    highlight: 'Road-snapped playback & halt log',
  },
  {
    id: 'dispatch',
    icon: 'dispatch',
    title: 'Coordinate Field Drivers',
    desc: 'Pair any Android driver phone in 30 seconds using a 6-digit code, monitor duty status, and assign routes with zero wiring.',
    highlight: '30-second QR or 6-digit phone pairing',
  },
  {
    id: 'idle',
    icon: 'idle',
    title: 'Reduce Unproductive Idle Time',
    desc: 'Identify extended bay waiting, late departures, and off-route detours through live stationary and speed triggers.',
    highlight: 'Automated halt & departure timeline',
  },
  {
    id: 'costs',
    icon: 'costs',
    title: 'Eliminate Tracker Hardware Bills',
    desc: 'Cut OBD-II box costs, SIM renewals, and workshop installation downtime—start running trucks cleanly from driver phones.',
    highlight: 'Zero hardware capex per vehicle',
  },
  {
    id: 'utilization',
    icon: 'utilization',
    title: 'Improve Vehicle Utilization',
    desc: 'Balance loads across Tata Ace, Eicher trucks, and school buses using daily trip-distance and turnaround visibility.',
    highlight: 'Per-vehicle trip & kilometer summary',
  },
  {
    id: 'compliance',
    icon: 'compliance',
    title: 'Protect Driver Off-Duty Privacy',
    desc: 'Clear Start Shift and End Shift controls stop background GPS when drivers go home, earning driver adoption and Play Store compliance.',
    highlight: 'Transparent On-Duty / Off-Duty switch',
  },
];

function ActionSpotIcon({ type }: { type: CardIconKey }) {
  switch (type) {
    case 'routes':
      return (
        <svg viewBox="0 0 48 48" className="w-11 h-11 shrink-0" aria-hidden="true">
          <rect x="4" y="6" width="32" height="24" rx="4" fill="#EEF4FF" stroke="#475569" strokeWidth="1.6" />
          <path d="M4 12h32" stroke="#475569" strokeWidth="1.6" />
          <circle cx="8" cy="9" r="1.1" fill="#F97316" />
          <circle cx="12" cy="9" r="1.1" fill="#FACC15" />
          <circle cx="16" cy="9" r="1.1" fill="#22C55E" />
          <path d="M9 24l6-5 5 3 8-7" fill="none" stroke="#1877F2" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="9" cy="24" r="2" fill="#FF7A00" />
          <circle cx="28" cy="15" r="2" fill="#10B981" />
          <circle cx="34" cy="31" r="10" fill="#FFFFFF" stroke="#334155" strokeWidth="1.6" />
          <path d="M34 25v6l4 2.5" fill="none" stroke="#FF7A00" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'dispatch':
      return (
        <svg viewBox="0 0 48 48" className="w-11 h-11 shrink-0" aria-hidden="true">
          <path
            d="M10 34L20 18L30 28L40 16"
            fill="none"
            stroke="#334155"
            strokeWidth="1.8"
            strokeDasharray="3 3"
          />
          <circle cx="20" cy="18" r="5" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.8" />
          <circle cx="30" cy="28" r="4" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.8" />
          <circle cx="40" cy="16" r="4" fill="#DCFCE7" stroke="#16A34A" strokeWidth="1.8" />
          <path
            d="M14 9c3.3 0 6 2.6 6 5.8 0 4.2-6 10.2-6 10.2S8 19 8 14.8C8 11.6 10.7 9 14 9z"
            fill="#16A34A"
          />
          <circle cx="14" cy="14.5" r="2.1" fill="#FFFFFF" />
          <path d="M7 10l4 2-2 4z" fill="#FF7A00" />
        </svg>
      );
    case 'idle':
      return (
        <svg viewBox="0 0 48 48" className="w-11 h-11 shrink-0" aria-hidden="true">
          <rect x="6" y="7" width="32" height="23" rx="4" fill="#F8FAFC" stroke="#475569" strokeWidth="1.6" />
          <rect x="11" y="18" width="4" height="8" rx="1" fill="#38BDF8" />
          <rect x="17" y="15" width="4" height="11" rx="1" fill="#22C55E" />
          <rect x="23" y="20" width="4" height="6" rx="1" fill="#F59E0B" />
          <rect x="29" y="13" width="4" height="13" rx="1" fill="#EF4444" />
          <path d="M10 14l9 4 8-5 7 3" fill="none" stroke="#0F172A" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="34" cy="31" r="10" fill="#FFFFFF" stroke="#334155" strokeWidth="1.6" />
          <path d="M34 26v5l3 2" fill="none" stroke="#0284C7" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'costs':
      return (
        <svg viewBox="0 0 48 48" className="w-11 h-11 shrink-0" aria-hidden="true">
          <rect x="6" y="7" width="31" height="22" rx="4" fill="#F1F5F9" stroke="#475569" strokeWidth="1.6" />
          <path d="M11 23l7-5 6 3 9-7" fill="none" stroke="#EF4444" strokeWidth="2" strokeLinecap="round" />
          <path d="M16 34c0-4.2 3.2-7.5 8-7.5h7c4.5 0 7.5 3.3 7.5 7.5v4.5H16V34z" fill="#FF7A00" stroke="#9A3412" strokeWidth="1.4" />
          <rect x="19" y="29" width="13" height="4" rx="1.5" fill="#E0F2FE" />
          <circle cx="21" cy="39" r="3.2" fill="#1E293B" />
          <circle cx="34" cy="39" r="3.2" fill="#1E293B" />
          <circle cx="21" cy="39" r="1.2" fill="#E2E8F0" />
          <circle cx="34" cy="39" r="1.2" fill="#E2E8F0" />
        </svg>
      );
    case 'utilization':
      return (
        <svg viewBox="0 0 48 48" className="w-11 h-11 shrink-0" aria-hidden="true">
          <circle cx="16" cy="24" r="10" fill="#E2E8F0" stroke="#475569" strokeWidth="1.6" />
          <circle cx="16" cy="24" r="4" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.6" />
          <path d="M8 14h15l4 5H6z" fill="#94A3B8" stroke="#334155" strokeWidth="1.5" />
          <circle cx="34" cy="14" r="4.5" fill="#FBBF24" />
          <path d="M29 22c0-2.5 2-4.5 5-4.5s5 2 5 4.5v11h-3v9h-4v-9h-3V22z" fill="#0EA5E9" stroke="#0369A1" strokeWidth="1.5" />
          <path d="M27 25l-5-3" stroke="#0284C7" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'compliance':
      return (
        <svg viewBox="0 0 48 48" className="w-11 h-11 shrink-0" aria-hidden="true">
          <rect x="12" y="6" width="20" height="36" rx="4" fill="#0F172A" stroke="#334155" strokeWidth="1.6" />
          <rect x="14.5" y="10" width="15" height="27" rx="2" fill="#F8FAFC" />
          <circle cx="22" cy="19" r="5" fill="#DCFCE7" stroke="#16A34A" strokeWidth="1.6" />
          <path d="M19.5 19l1.8 1.8 3.2-3.4" fill="none" stroke="#16A34A" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="17" y="27" width="10" height="3.5" rx="1.75" fill="#10B981" />
          <circle cx="36" cy="30" r="8" fill="#FFF7ED" stroke="#FF7A00" strokeWidth="1.6" />
          <path d="M36 26v4l2.5 2" fill="none" stroke="#FF7A00" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
  }
}

export function ActionCarousel() {
  // 4 discrete pages like TrackingHAWK Screenshot #4: indices 0..3 slide a 3-card window through 6 items
  const [page, setPage] = useState(0);
  const [selectedId, setSelectedId] = useState<string>(ACTION_ITEMS[0].id);

  const visibleCards = [
    ACTION_ITEMS[page % ACTION_ITEMS.length],
    ACTION_ITEMS[(page + 1) % ACTION_ITEMS.length],
    ACTION_ITEMS[(page + 2) % ACTION_ITEMS.length],
  ];

  const selectedCard = ACTION_ITEMS.find((item) => item.id === selectedId) ?? visibleCards[0];

  const handlePrev = () => {
    setPage((prev) => (prev === 0 ? 3 : prev - 1));
  };

  const handleNext = () => {
    setPage((prev) => (prev === 3 ? 0 : prev + 1));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="text-center sm:text-left space-y-2 max-w-2xl">
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#112b48]">
            Turn Location Data into Action
          </h2>
          <p className="text-sm sm:text-base text-[#5a6c82]">
            Operational insight for commercial vehicles, assets, and field driving teams
          </p>
        </div>

        <div className="flex items-center justify-center sm:justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous operational cards"
            className="w-9 h-9 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-[#112b48] flex items-center justify-center shadow-sm transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next operational cards"
            className="w-9 h-9 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-[#112b48] flex items-center justify-center shadow-sm transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 3-Card Interactive Window */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {visibleCards.map((card) => {
          const isSelected = card.id === selectedCard.id;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => setSelectedId(card.id)}
              className={`text-left p-6 rounded-2xl border transition-all duration-200 cursor-pointer flex flex-col justify-between space-y-4 ${
                isSelected
                  ? 'bg-gradient-to-b from-white to-[#eef4ff] border-[#1877f2]/40 shadow-[0_14px_34px_rgba(24,119,242,0.10)] -translate-y-0.5'
                  : 'bg-gradient-to-b from-white to-[#f6f8fd] border-slate-200/80 shadow-[0_10px_28px_rgba(20,55,105,0.05)] hover:border-slate-300'
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center gap-3.5">
                  <ActionSpotIcon type={card.icon} />
                  <h3 className="font-display font-bold text-lg text-[#163451] leading-snug">
                    {card.title}
                  </h3>
                </div>
                <p className="text-sm text-[#586b82] leading-relaxed">{card.desc}</p>
              </div>

              <div className="pt-2 border-t border-slate-200/70 flex items-center justify-between text-xs font-semibold text-[#1467e8]">
                <span>{card.highlight}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Interactive 4-Dot Paginator + Active Capability Strip */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-1">
        <div className="flex items-center gap-2 mx-auto sm:mx-0">
          {[0, 1, 2, 3].map((dotIdx) => (
            <button
              key={dotIdx}
              type="button"
              aria-label={`Slide set ${dotIdx + 1}`}
              onClick={() => {
                setPage(dotIdx);
                setSelectedId(ACTION_ITEMS[dotIdx].id);
              }}
              className={`h-2.5 rounded-full transition-all cursor-pointer ${
                page === dotIdx ? 'w-6 bg-[#1467e8]' : 'w-2.5 bg-slate-300 hover:bg-slate-400'
              }`}
            />
          ))}
        </div>

        <Link
          href="/fleet"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#112b48] hover:text-[#1467e8] transition-colors"
        >
          <span>Explore &ldquo;{selectedCard.title}&rdquo; in Live Fleet Console</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
