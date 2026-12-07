'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  MapPin,
  WifiOff,
  Share2,
  Check,
  Copy,
  RefreshCw,
  ArrowUpRight,
  Clock,
  Truck,
} from 'lucide-react';

interface VehicleSample {
  id: string;
  plate: string;
  vehicleType: string;
  corridor: string;
  driver: string;
  speedKmh: number;
  batteryPct: number;
  duty: 'On Duty' | 'Depot Halt';
  queuedPoints: number;
  etaText: string;
  photo: string;
  checkpoints: { time: string; place: string; state: string }[];
  shareToken: string;
}

const VEHICLES: VehicleSample[] = [
  {
    id: 'up80',
    plate: 'UP-80-GY-1042',
    vehicleType: 'Tata Ace Gold · Agra Depot',
    corridor: 'Agra Hub -> Mathura -> Okhla Phase II',
    driver: 'Ramesh Yadav',
    speedKmh: 58,
    batteryPct: 84,
    duty: 'On Duty',
    queuedPoints: 0,
    etaText: '18 min to Okhla Gate',
    photo: '/images/cards/realtime-highway.jpg',
    shareToken: 'gy-live-up80-okhla',
    checkpoints: [
      { time: '06:15', place: 'Agra Sikandra Hub', state: 'Shift Started' },
      { time: '07:42', place: 'Yamuna Expy KM 78', state: '58 km/h Live' },
      { time: '08:19', place: 'Jewar Toll Plaza', state: '4G Buffered · Synced' },
      { time: '09:05', place: 'Delhi Okhla Gate', state: 'ETA 18 min' },
    ],
  },
  {
    id: 'dl1c',
    plate: 'DL-1C-BY-4409',
    vehicleType: 'Campus Bus #14 · South Delhi',
    corridor: 'Vasant Kunj -> RK Puram -> Campus Gate',
    driver: 'Suresh Tiwari',
    speedKmh: 34,
    batteryPct: 91,
    duty: 'On Duty',
    queuedPoints: 0,
    etaText: '9 min to Campus Gate',
    photo: '/images/cards/school-bus.jpg',
    shareToken: 'gy-bus14-morning',
    checkpoints: [
      { time: '07:10', place: 'Sector D Gate Pickup', state: '14 Students' },
      { time: '07:28', place: 'Munirka Flyover', state: '34 km/h Live' },
      { time: '07:41', place: 'RK Puram Sector 6', state: 'Parent Link Active' },
      { time: '07:50', place: 'School Main Gate', state: 'ETA 9 min' },
    ],
  },
  {
    id: 'mh04',
    plate: 'MH-04-DK-8821',
    vehicleType: 'Eicher 14ft · Lonavala Ghat',
    corridor: 'Pune Chakan -> Khalapur -> Nhava Sheva',
    driver: 'Mahesh Shinde',
    speedKmh: 46,
    batteryPct: 77,
    duty: 'On Duty',
    queuedPoints: 6,
    etaText: '42 min to Container Terminal',
    photo: '/images/cards/offline-highway.jpg',
    shareToken: 'gy-cargo-mh04-jnpt',
    checkpoints: [
      { time: '05:30', place: 'Chakan Auto Bay', state: 'Departed' },
      { time: '06:55', place: 'Khandala Tunnel Deadzone', state: '6 pts Queued Offline' },
      { time: '07:04', place: 'Khalapur Toll 4G', state: 'Batch Flushed Cleanly' },
      { time: '07:46', place: 'JNPT Yard Gate 2', state: 'ETA 42 min' },
    ],
  },
];

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Detect Movement on Shift',
    desc: 'Capture GPS coordinates, speed, heading, and charging telemetry every 5 seconds only while the driver is On Duty.',
    view: 'telemetry' as const,
  },
  {
    num: '02',
    title: 'Buffer & Filter Signal Noise',
    desc: 'Queue GPS fixes offline in SQLite through highway ghats or tunnels and reject impossible cell-tower location spikes.',
    view: 'offline' as const,
  },
  {
    num: '03',
    title: 'Trigger Geofences & Live Share',
    desc: 'Alert hub managers on depot arrival and share expiring WhatsApp live-tracking links with buyers or parents.',
    view: 'share' as const,
  },
];

const FEATURE_PILLS = [
  { label: 'Offline SQLite Queue', stepIdx: 1 },
  { label: 'Route Playback', stepIdx: 0 },
  { label: 'Driver Duty Mode', stepIdx: 0 },
  { label: 'Geofence Alerts', stepIdx: 2 },
  { label: 'WhatsApp Live Share', stepIdx: 2 },
];

export function OperationsPreview() {
  const [stepIdx, setStepIdx] = useState(0);
  const [vehicleIdx, setVehicleIdx] = useState(0);
  const [syncedClicks, setSyncedClicks] = useState(0);
  const [copied, setCopied] = useState(false);

  const vehicle = VEHICLES[vehicleIdx];
  const pendingQueue = stepIdx === 1 && syncedClicks === 0 ? Math.max(vehicle.queuedPoints, 4) : 0;

  const handleCopyShare = () => {
    const shareUrl = `https://garunyaan.in/track/${vehicle.shareToken}`;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
      {/* Left Interactive Workflow Flow */}
      <div className="lg:col-span-5 space-y-6">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/75 border border-blue-200/70 text-[11px] font-bold tracking-[0.14em] uppercase text-[#0c61c1] backdrop-blur">
          <span className="w-2 h-2 rounded-full bg-[#64bd45] shadow-[0_0_0_5px_rgba(100,189,69,0.14)]" />
          <span>Operations Layer</span>
        </div>

        <h2 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#102c4a] leading-[1.04]">
          From Phone Signals to Clear Next Steps
        </h2>

        <p className="text-base text-[#5d7188] leading-relaxed">
          GarunYaan turns smartphone GPS into road-accurate trips, offline-resilient route history,
          and customer-ready live tracking links—try switching vehicles and workflow stages beside
          this panel.
        </p>

        {/* Connected Vertical Pipeline */}
        <div className="relative space-y-2">
          <div
            aria-hidden="true"
            className="hidden sm:block absolute left-5 top-8 bottom-8 w-px bg-gradient-to-b from-[#4b9bf2] to-[#64bd45]"
          />
          {WORKFLOW_STEPS.map((step, idx) => {
            const active = idx === stepIdx;
            return (
              <button
                key={step.num}
                type="button"
                onClick={() => {
                  setStepIdx(idx);
                  if (idx === 1) setSyncedClicks(0);
                }}
                className={`relative w-full text-left p-3.5 rounded-2xl border transition-all flex items-start gap-4 cursor-pointer ${
                  active
                    ? 'bg-white/90 border-[#1467e8]/25 shadow-[0_12px_30px_rgba(24,74,124,0.08)] translate-x-1'
                    : 'bg-transparent border-transparent hover:bg-white/60'
                }`}
              >
                <span
                  className={`relative z-10 w-10 h-10 rounded-xl border text-xs font-bold flex items-center justify-center shrink-0 transition-colors ${
                    active
                      ? 'bg-[#1467e8] border-[#1467e8] text-white shadow-sm'
                      : 'bg-white border-[#d5e6f8] text-[#176dce]'
                  }`}
                >
                  {step.num}
                </span>
                <div>
                  <h3 className="font-display font-bold text-base text-[#183957]">{step.title}</h3>
                  <p className="text-xs sm:text-sm text-[#65788d] mt-1 leading-relaxed">{step.desc}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Clickable Capability Filter Pills */}
        <div className="flex flex-wrap gap-2 pt-1">
          {FEATURE_PILLS.map((pill) => {
            const isActive = stepIdx === pill.stepIdx;
            return (
              <button
                key={pill.label}
                type="button"
                onClick={() => setStepIdx(pill.stepIdx)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#102c4a] text-white border-[#102c4a]'
                    : 'bg-white/75 text-[#4b657e] border-slate-200/80 hover:bg-white'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Interactive Frosted Dispatch Workbench */}
      <div className="lg:col-span-7">
        <div className="rounded-[28px] p-3 sm:p-4 bg-white/65 border border-white/85 shadow-[0_36px_90px_rgba(36,77,119,0.18)] backdrop-blur-xl space-y-3">
          {/* Interactive Vehicle Selector Bar */}
          <div className="px-2 pt-1 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#284a6c]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#64bd45] shadow-[0_0_0_5px_rgba(100,189,69,0.14)]" />
              <span>Interactive Dispatch Workbench</span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {VEHICLES.map((v, idx) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    setVehicleIdx(idx);
                    setSyncedClicks(0);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    idx === vehicleIdx
                      ? 'bg-[#102c4a] text-white'
                      : 'bg-white/80 text-slate-600 hover:bg-white border border-slate-200/70'
                  }`}
                >
                  {v.plate}
                </button>
              ))}
            </div>
          </div>

          {/* Inner Screen Area with Real Highway/Vehicle Photo + Live Checkpoint Timeline */}
          <div className="rounded-[20px] bg-white border border-slate-200/80 overflow-hidden shadow-sm">
            {/* Real Scene Banner */}
            <div className="relative h-44 sm:h-52 w-full overflow-hidden bg-[#0a2142]">
              <img
                src={vehicle.photo}
                alt={vehicle.vehicleType}
                className="w-full h-full object-cover transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#061830]/90 via-[#061830]/35 to-transparent" />

              <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/92 text-[#0B1633] text-xs font-bold shadow-sm">
                  <Truck className="w-3.5 h-3.5 text-[#FF7A00]" />
                  <span>{vehicle.vehicleType}</span>
                </span>
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/90 text-white text-[11px] font-bold">
                  {vehicle.duty} · {vehicle.speedKmh} km/h
                </span>
              </div>

              <div className="absolute bottom-3.5 left-4 right-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2 text-white">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-sky-200 font-semibold">
                    Driver: {vehicle.driver} · Phone Battery {vehicle.batteryPct}%
                  </div>
                  <div className="font-display font-bold text-lg">{vehicle.corridor}</div>
                </div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white/15 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/20 shrink-0">
                  <Clock className="w-3.5 h-3.5 text-[#FF9E44]" />
                  <span>{vehicle.etaText}</span>
                </div>
              </div>
            </div>

            {/* Interactive Step-Specific Workbench Panel */}
            <div className="p-4 sm:p-5 space-y-4">
              {/* 4-Stop Interactive Route Timeline */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                {vehicle.checkpoints.map((cp, idx) => (
                  <div
                    key={cp.place}
                    className={`p-3 rounded-xl border text-xs transition-colors ${
                      idx === vehicle.checkpoints.length - 1
                        ? 'bg-blue-50/70 border-blue-200 text-[#0B1633]'
                        : 'bg-slate-50 border-slate-200/80 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold text-[11px] text-slate-500 mb-1">
                      <span>{cp.time}</span>
                      <MapPin className="w-3 h-3 text-[#FF7A00]" />
                    </div>
                    <div className="font-semibold text-[#102c4a] leading-snug">{cp.place}</div>
                    <div className="text-[11px] text-[#1467e8] font-medium mt-0.5">{cp.state}</div>
                  </div>
                ))}
              </div>

              {/* Action Controls Changing per Workflow Step */}
              <div className="rounded-xl bg-[#f4f8fd] border border-slate-200/80 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                {stepIdx === 1 ? (
                  <>
                    <div className="flex items-center gap-2.5 text-xs">
                      <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                        <WifiOff className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-bold text-[#102c4a]">
                          {pendingQueue > 0
                            ? `${pendingQueue} GPS coordinates waiting in SQLite dead-zone queue`
                            : 'All highway points synced cleanly — zero trip gaps'}
                        </div>
                        <div className="text-slate-600">
                          Batch upload verifies timestamp order &amp; filters cell-tower jumps
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSyncedClicks((c) => c + 1)}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#102c4a] hover:bg-[#173f69] text-white text-xs font-semibold shrink-0 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{pendingQueue > 0 ? 'Flush 4G Batch Now' : 'Re-verify Sync'}</span>
                    </button>
                  </>
                ) : stepIdx === 2 ? (
                  <>
                    <div className="flex items-center gap-2.5 text-xs">
                      <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                        <Share2 className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-bold text-[#102c4a]">
                          Expiring Tracking Link: garunyaan.in/track/{vehicle.shareToken}
                        </div>
                        <div className="text-slate-600">
                          Customer or parent opens live map directly in browser—no app needed
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyShare}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FF7A00] hover:bg-[#EA580C] text-white text-xs font-semibold shrink-0 cursor-pointer"
                    >
                      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? 'Link Copied' : 'Copy Live Link'}</span>
                    </button>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-2.5 text-xs">
                      <div className="w-8 h-8 rounded-lg bg-blue-100 text-[#1467e8] flex items-center justify-center shrink-0">
                        <MapPin className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-bold text-[#102c4a]">
                          Active corridor synced via WebSocket · Last ping 4s ago
                        </div>
                        <div className="text-slate-600">
                          Inspect live vehicles, route playback, and geofences on the map console
                        </div>
                      </div>
                    </div>
                    <Link
                      href="/fleet"
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1467e8] hover:bg-[#0d54c4] text-white text-xs font-semibold shrink-0"
                    >
                      <span>Open Full Live Map</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
