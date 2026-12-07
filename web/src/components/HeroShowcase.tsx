'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Pause,
  Play,
  ChevronLeft,
  ChevronRight,
  Smartphone,
  MapPin,
  ShieldCheck,
  ArrowUpRight,
} from 'lucide-react';

interface ShowcaseSlide {
  id: string;
  tag: string;
  title: string;
  caption: string;
  image: string;
  metricLabel: string;
  metricValue: string;
  statusLabel: string;
}

const SLIDES: ShowcaseSlide[] = [
  {
    id: 'dispatch-desk',
    tag: 'Web Dispatch Console',
    title: 'Live Expressway & Hub Visibility',
    caption:
      'Track Tata Ace, Eicher cargo trucks, and city vans directly from any browser alongside active driver duty status.',
    image: '/images/hero-fleet-showcase.jpg',
    metricLabel: 'Route Corridor',
    metricValue: 'Agra -> Yamuna Expy',
    statusLabel: 'On Duty · 5s Sync',
  },
  {
    id: 'driver-cab',
    tag: 'Driver Android Beacon',
    title: '30-Second Phone Pairing',
    caption:
      'Drivers enter a 6-digit code in the app once and toggle Start Shift—no OBD box, wiring, or extra SIM card.',
    image: '/images/cards/driver-phone.jpg',
    metricLabel: 'Battery Impact',
    metricValue: '< 4% per hour',
    statusLabel: 'GPS Lock · 8m Accuracy',
  },
  {
    id: 'hub-operations',
    tag: 'Depot & Yard Dispatch',
    title: 'Loading Bay & Geofence Control',
    caption:
      'Monitor morning dispatch, bay turnaround time, and offline 4G queuing across multi-branch logistics hubs.',
    image: '/images/fleet-hub.jpg',
    metricLabel: 'Sync Continuity',
    metricValue: 'SQLite Offline Queue',
    statusLabel: 'Bay 3 -> Active Dispatch',
  },
];

export function HeroShowcase() {
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % SLIDES.length);
    }, 5200);
    return () => clearInterval(timer);
  }, [playing]);

  const current = SLIDES[active];

  return (
    <div className="relative rounded-[28px] bg-gradient-to-br from-[#f4f7fb] via-[#ffffff] to-[#e6eef7] p-2.5 sm:p-3 shadow-[0_34px_80px_rgba(0,8,25,0.44)] border border-white/60 text-[#0B1633]">
      {/* Real Editorial Showcase Frame */}
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[22px] bg-[#071630]">
        {SLIDES.map((slide, idx) => (
          <img
            key={slide.id}
            src={slide.image}
            alt={slide.title}
            className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 ${
              idx === active ? 'opacity-100 scale-100' : 'opacity-0 scale-[1.03] pointer-events-none'
            }`}
          />
        ))}

        {/* Clean Top Badge & Slide Controls */}
        <div className="absolute inset-x-0 top-0 p-3.5 sm:p-4 flex items-center justify-between gap-2 bg-gradient-to-b from-[#041226]/70 via-[#041226]/25 to-transparent">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/92 backdrop-blur-md text-[11px] font-bold text-[#0B1633] shadow-sm">
            <img src="/images/garunyaan-mark.png" alt="" className="h-4 w-auto object-contain" />
            <span>{current.tag}</span>
          </div>

          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#061a31]/80 border border-white/15 backdrop-blur-md text-[11px] font-medium text-emerald-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>{current.statusLabel}</span>
          </div>
        </div>

        {/* Bottom Overlay Bar + Playback Controls (Matching TrackingHAWK Hero Frame) */}
        <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 bg-gradient-to-t from-[#041226]/90 via-[#041226]/55 to-transparent flex items-end justify-between gap-4">
          <div className="space-y-1 max-w-md text-white">
            <h2 className="font-display text-base sm:text-lg font-bold tracking-tight leading-snug">
              {current.title}
            </h2>
            <p className="text-xs text-slate-200/90 line-clamp-2 leading-relaxed">
              {current.caption}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              aria-label="Previous showcase slide"
              onClick={() => setActive((prev) => (prev - 1 + SLIDES.length) % SLIDES.length)}
              className="w-9 h-9 rounded-xl bg-[#05192f]/70 hover:bg-[#1467e8] border border-white/25 text-white flex items-center justify-center backdrop-blur-md transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label={playing ? 'Pause slideshow' : 'Play slideshow'}
              onClick={() => setPlaying((p) => !p)}
              className="w-9 h-9 rounded-xl bg-[#05192f]/70 hover:bg-[#1467e8] border border-white/25 text-white flex items-center justify-center backdrop-blur-md transition-colors cursor-pointer"
            >
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
            <button
              type="button"
              aria-label="Next showcase slide"
              onClick={() => setActive((prev) => (prev + 1) % SLIDES.length)}
              className="w-9 h-9 rounded-xl bg-[#05192f]/70 hover:bg-[#1467e8] border border-white/25 text-white flex items-center justify-center backdrop-blur-md transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Bottom Strip: Switch Slides Directly & Quick Link */}
      <div className="pt-2.5 px-1.5 pb-1 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5">
          {SLIDES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setActive(idx);
                setPlaying(false);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                idx === active
                  ? 'bg-[#071a31] text-white shadow-sm'
                  : 'bg-white/70 text-slate-600 hover:bg-white hover:text-[#0B1633]'
              }`}
            >
              {idx === 0 && <MapPin className="w-3.5 h-3.5 text-[#FF7A00]" />}
              {idx === 1 && <Smartphone className="w-3.5 h-3.5 text-[#FF7A00]" />}
              {idx === 2 && <ShieldCheck className="w-3.5 h-3.5 text-[#FF7A00]" />}
              <span className="hidden sm:inline">{s.tag}</span>
              <span className="sm:hidden">{idx + 1}</span>
            </button>
          ))}
        </div>

        <Link
          href="/fleet"
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-[#0B1633] font-semibold transition-colors"
        >
          <span>{current.metricValue}</span>
          <ArrowUpRight className="w-3.5 h-3.5 text-[#FF7A00]" />
        </Link>
      </div>
    </div>
  );
}
