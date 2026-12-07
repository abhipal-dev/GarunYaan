import Link from 'next/link';
import {
  MapPin,
  ShieldAlert,
  Smartphone,
  Share2,
  Users,
  Bus,
  Truck,
  ArrowRight,
  Play,
  BatteryCharging,
  WifiOff,
  Building2,
  Route,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { HeroShowcase } from '@/components/HeroShowcase';
import { ActionCarousel } from '@/components/ActionCarousel';
import { OperationsPreview } from '@/components/OperationsPreview';

type BenefitIconKey = 'overtime' | 'hardware' | 'productivity' | 'service';

const VALUE_CARDS: {
  num: string;
  title: string;
  desc: string;
  icon: BenefitIconKey;
}[] = [
  {
    num: '01',
    title: 'Control Overtime and Delays',
    desc: 'Use live phone GPS and accurate shift timestamps to schedule work cleanly, reduce avoidable halts, and keep trucks productive.',
    icon: 'overtime',
  },
  {
    num: '02',
    title: 'Skip Hardware and Wiring Bills',
    desc: 'Eliminate dedicated OBD-II boxes, extra IoT SIM renewals, and workshop installation downtime by pairing existing driver phones.',
    icon: 'hardware',
  },
  {
    num: '03',
    title: 'Improve Fleet Productivity',
    desc: 'Measure trip durations and route adherence, inspect road playback, and give dispatchers clear live context across hubs.',
    icon: 'productivity',
  },
  {
    num: '04',
    title: 'Deliver Dependable Service',
    desc: 'Share temporary browser-based tracking links with buyers or parents so everyone has reliable ETAs without app friction.',
    icon: 'service',
  },
];

function BenefitSpotIcon({ type }: { type: BenefitIconKey }) {
  switch (type) {
    case 'overtime':
      return (
        <svg viewBox="0 0 40 40" className="w-10 h-10" aria-hidden="true">
          <path d="M8 7h14M10 7c0 6 5 8 5 11s-5 5-5 11h10c0-6-5-8-5-11s5-5 5-11" fill="none" stroke="#0B5FBD" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M11 26h8" stroke="#F97316" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="26" cy="24" r="9" fill="#FFFFFF" stroke="#1E3A5F" strokeWidth="1.8" />
          <path d="M26 19v5l3.2 2" fill="none" stroke="#16A34A" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'hardware':
      return (
        <svg viewBox="0 0 40 40" className="w-10 h-10" aria-hidden="true">
          <rect x="8" y="6" width="16" height="28" rx="3.5" fill="#EFF6FF" stroke="#1E3A5F" strokeWidth="1.7" />
          <rect x="11" y="10" width="10" height="17" rx="1.5" fill="#DBEAFE" />
          <circle cx="16" cy="30.5" r="1.3" fill="#1E3A5F" />
          <path d="M22 14l5-4 5 4v6c0 4.5-2.5 8-5 9.5-2.5-1.5-5-5-5-9.5v-6z" fill="#FFEDD5" stroke="#EA580C" strokeWidth="1.7" />
          <path d="M24.5 18.5l2 2 3.5-3.5" fill="none" stroke="#16A34A" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'productivity':
      return (
        <svg viewBox="0 0 40 40" className="w-10 h-10" aria-hidden="true">
          <path d="M7 31V9M7 31h26" stroke="#334155" strokeWidth="1.7" strokeLinecap="round" />
          <rect x="11" y="21" width="4" height="10" rx="1" fill="#38BDF8" />
          <rect x="17" y="17" width="4" height="14" rx="1" fill="#FBBF24" />
          <rect x="23" y="19" width="4" height="12" rx="1" fill="#34D399" />
          <rect x="29" y="13" width="4" height="18" rx="1" fill="#F97316" />
          <path d="M10 17l7-5 7 3 8-7" fill="none" stroke="#1E3A5F" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="32" cy="8" r="2" fill="#16A34A" />
        </svg>
      );
    case 'service':
      return (
        <svg viewBox="0 0 40 40" className="w-10 h-10" aria-hidden="true">
          <circle cx="22" cy="18" r="6" fill="#BAE6FD" stroke="#0284C7" strokeWidth="1.7" />
          <path d="M12 33c0-4.8 4.4-8.5 10-8.5s10 3.7 10 8.5" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.7" strokeLinecap="round" />
          <rect x="6" y="7" width="15" height="10" rx="2.5" fill="#FFF7ED" stroke="#EA580C" strokeWidth="1.6" />
          <path d="M9.5 11.5h8M9.5 14h5" stroke="#EA580C" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
  }
}

const COMMAND_POINTS = [
  {
    num: '01',
    title: 'Respond Before Delays Escalate',
    desc: 'Use live phone GPS and geofence notifications to spot route deviations, toll queues, and overdue hub arrivals while you can still act.',
  },
  {
    num: '02',
    title: 'Protect Every Operating Shift',
    desc: 'Clear On-Duty and Off-Duty controls respect driver privacy outside work hours while keeping dispatch logs accurate during active trips.',
  },
  {
    num: '03',
    title: 'Make Decisions with Evidence',
    desc: 'Inspect road routes, stationary dwell times, speed logs, battery percentage, and offline upload batches from one clean timeline.',
  },
];

const PLATFORM_MODES = [
  {
    tag: 'MOBILE BEACON',
    name: 'Driver Android App',
    detail: 'Foreground location service with On-Duty toggle and SQLite offline queue.',
    Icon: Smartphone,
  },
  {
    tag: 'DISPATCH CONSOLE',
    name: 'Fleet Web Dashboard',
    detail: 'Live MapLibre view, route playback, and vehicle management across branches.',
    Icon: MapPin,
  },
  {
    tag: 'PUBLIC LINK',
    name: 'WhatsApp Share View',
    detail: 'Expiring browser tracking URL for buyers, brokers, and school parents.',
    Icon: Share2,
  },
  {
    tag: 'MULTI-TENANT',
    name: 'Root · Admin · Fleet',
    detail: 'Role-isolated workspaces built for platform owners, resellers, and fleets.',
    Icon: Building2,
  },
];

const OPERATION_TOOLS = [
  {
    category: 'FLEET VISIBILITY',
    title: 'Real-Time Monitoring',
    desc: 'See live vehicle positions, speed, heading, and shift status synced over WebSockets.',
    image: '/images/cards/realtime-highway.jpg',
    Icon: MapPin,
  },
  {
    category: 'PRIVACY & CONTROL',
    title: 'Driver Duty Mode',
    desc: 'Drivers tap Start Shift when driving and End Shift when off duty—clear consent & privacy.',
    image: '/images/cards/driver-phone.jpg',
    Icon: Users,
  },
  {
    category: 'TRIP AUDITING',
    title: 'Route History & Playback',
    desc: 'Replay completed highway corridors step by step with noisy cell-tower jumps filtered out.',
    image: '/images/cards/route-playback.jpg',
    Icon: Route,
  },
  {
    category: 'BOUNDARY ALERTS',
    title: 'Geo-Fence Triggers',
    desc: 'Receive entry and exit notifications around depots, plants, warehouses, and school gates.',
    image: '/images/cards/geofence-depot.jpg',
    Icon: ShieldAlert,
  },
  {
    category: 'HIGHWAY RESILIENCE',
    title: 'Offline 4G Queue',
    desc: 'Stores coordinates in local SQLite across ghats or tunnels and flushes once back on 4G.',
    image: '/images/cards/offline-highway.jpg',
    Icon: WifiOff,
  },
  {
    category: 'DEVICE HEALTH',
    title: 'Battery & Anti-Spoof',
    desc: 'Monitor phone battery level, charging state, GPS accuracy, and mock-location detection.',
    image: '/images/cards/device-health.jpg',
    Icon: BatteryCharging,
  },
  {
    category: 'CARGO & TRANSIT',
    title: 'Commercial Truck Fleets',
    desc: 'Track Tata Ace, Bolero pickups, and heavy intercity trucks without wiring workshops.',
    image: '/images/cards/cargo-fleet.jpg',
    Icon: Truck,
  },
  {
    category: 'SCHOOL & STAFF',
    title: 'Bus & Shuttle Tracking',
    desc: 'Give transport teams live bus oversight and share temporary morning route links.',
    image: '/images/cards/school-bus.jpg',
    Icon: Bus,
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen w-full flex flex-col bg-white text-[#102c4a]">
      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-40 w-full border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
        <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="shrink-0">
            <BrandLogo size="md" />
          </Link>

          <nav className="hidden lg:flex items-center gap-8 text-sm font-medium text-slate-600">
            <a href="#top" className="text-[#1467e8] font-semibold">
              Home
            </a>
            <a href="#advantages" className="hover:text-[#102c4a] transition-colors">
              Advantages
            </a>
            <a href="#operations" className="hover:text-[#102c4a] transition-colors">
              Features
            </a>
            <a href="#workflow" className="hover:text-[#102c4a] transition-colors">
              Platform
            </a>
            <a href="#pricing" className="hover:text-[#102c4a] transition-colors">
              Pricing
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/login"
              className="px-4 py-2 text-sm font-semibold text-[#102c4a] border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors"
            >
              App Login
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-gradient-to-br from-[#FF7A00] to-[#EA580C] hover:opacity-95 rounded-xl shadow-sm transition"
            >
              <span>Start Free</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full">
        {/* Band 1: Full-Viewport Deep Navy Hero (TrackingHAWK Hero Background + Typography) */}
        <section
          id="top"
          className="gy-hero-bg w-full min-h-[min(860px,calc(100vh-64px))] flex items-center text-white overflow-hidden"
        >
          <div className="gy-hero-grid" aria-hidden="true" />

          <div className="relative z-10 w-full max-w-[1400px] mx-auto px-4 sm:px-8 py-14 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-5 space-y-6">
              <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-white/[0.08] border border-white/[0.17] text-[10px] font-bold tracking-[0.15em] text-[#cce7ff] uppercase backdrop-blur-md">
                <span className="w-2 h-2 rounded-full bg-[#70cf4f] shadow-[0_0_0_5px_rgba(112,207,79,0.13)]" />
                <span>Connected Fleet Intelligence</span>
              </div>

              <h1 className="font-display text-5xl sm:text-6xl xl:text-[68px] font-bold tracking-[-0.03em] leading-[0.98] text-white">
                See Every Journey.{' '}
                <span className="block text-[#8ac8ff]">Lead Every Decision.</span>
              </h1>

              <p className="text-base sm:text-lg text-[#d4dfeb] leading-[1.7] max-w-xl">
                Unify live vehicle locations, road trip history, and driver shift visibility using
                just an Android smartphone—zero GPS boxes, zero workshop wiring, zero extra SIMs.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-2 min-h-[52px] px-6 rounded-[14px] bg-gradient-to-br from-[#FF7A00] to-[#EA580C] hover:-translate-y-0.5 text-sm font-bold text-white shadow-[0_14px_30px_rgba(234,88,12,0.34)] transition-all"
                >
                  <span>Start Free Account</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/fleet"
                  className="inline-flex items-center gap-2 min-h-[52px] px-6 rounded-[14px] bg-white/[0.09] hover:bg-white/[0.15] border border-white/[0.22] text-sm font-bold text-white backdrop-blur-md hover:-translate-y-0.5 transition-all"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Open Live Map</span>
                </Link>
              </div>

              <div className="pt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-[10px] font-bold tracking-[0.09em] text-[#9fb1c5] uppercase">
                <span className="inline-flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#64bd45]" />
                  Live Visibility
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#64bd45]" />
                  Zero Hardware Cost
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#64bd45]" />
                  Connected Workflows
                </span>
              </div>
            </div>

            <div className="lg:col-span-7">
              <HeroShowcase />
            </div>
          </div>
        </section>

        {/* Band 2: TrackingHAWK-Matched Light Architectural Grid + Sky/Mint Orbs */}
        <section id="advantages" className="gy-benefits-bg w-full py-20 lg:py-24 border-b border-slate-200/70">
          {/* Corner Soft Radial Auras */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-56 -left-24 w-[430px] h-[430px] rounded-full blur-xl"
            style={{ background: 'radial-gradient(circle, rgba(20, 103, 232, 0.22), transparent 68%)' }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-64 -right-28 w-[430px] h-[430px] rounded-full blur-xl"
            style={{ background: 'radial-gradient(circle, rgba(100, 189, 69, 0.22), transparent 68%)' }}
          />

          <div className="relative z-10 w-full max-w-[1400px] mx-auto px-4 sm:px-8 space-y-12">
            <div className="text-center max-w-3xl mx-auto space-y-3">
              <div className="inline-flex px-3.5 py-1.5 rounded-full bg-white/70 border border-blue-500/15 text-[10px] font-bold uppercase tracking-[0.14em] text-[#0b5fbd] backdrop-blur-md shadow-sm">
                Connected Fleet Intelligence
              </div>
              <h2 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#112b48] leading-[1.06]">
                Operate with Greater Control
              </h2>
              <p className="text-base sm:text-lg text-[#64768c]">
                Practical advantages of connected phone-based fleet management
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {VALUE_CARDS.map((card) => (
                <div
                  key={card.num}
                  className="group relative overflow-hidden rounded-[24px] border border-white/80 bg-gradient-to-br from-white/80 to-white/50 p-7 min-h-[320px] shadow-[0_18px_45px_rgba(36,72,109,0.10)] backdrop-blur-xl flex flex-col justify-between hover:-translate-y-2 hover:shadow-[0_26px_60px_rgba(28,70,115,0.16)] transition-all duration-300"
                >
                  {/* Soft Pastel Quarter-Circle Corner Tint */}
                  <div
                    aria-hidden="true"
                    className="absolute top-0 right-0 w-28 h-28 rounded-bl-full pointer-events-none"
                    style={{
                      background:
                        'linear-gradient(145deg, rgba(20, 103, 232, 0.10), rgba(100, 189, 69, 0.08))',
                    }}
                  />

                  <div className="relative z-10 space-y-5">
                    <div className="w-16 h-16 rounded-[18px] bg-white/85 border border-white shadow-[0_10px_24px_rgba(24,74,124,0.10)] flex items-center justify-center">
                      <BenefitSpotIcon type={card.icon} />
                    </div>
                    <h3 className="font-display font-bold text-[19px] text-[#163451] leading-snug">
                      {card.title}
                    </h3>
                    <p className="text-sm text-[#60738a] leading-[1.65]">{card.desc}</p>
                  </div>

                  <div className="relative z-10 text-right font-display font-extrabold text-[52px] leading-none text-[#144d89]/[0.09] select-none pt-4">
                    {card.num}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Band 3: Deep Midnight Navy Split Band over Real Highway Backdrop (Screenshot 3) */}
        <section className="gy-control-bg w-full py-20 lg:py-28 text-white">
          <div className="relative z-10 w-full max-w-[1400px] mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-5 space-y-6">
              <div className="inline-flex items-center gap-3 text-xs font-bold tracking-[0.16em] uppercase text-[#77bdff]">
                <span className="w-7 h-0.5 rounded bg-[#55dc8b]" />
                <span>Command Every Movement</span>
              </div>

              <h2 className="font-display text-4xl sm:text-5xl xl:text-[58px] font-bold tracking-[-0.03em] leading-[1.04]">
                Turn Fleet Visibility into Operational Control
              </h2>

              <p className="text-base sm:text-lg text-[#e6f0fc]/80 leading-[1.72]">
                GarunYaan brings live locations, journey history, driver duty status, and route
                alerts into one intelligent view—helping your dispatch team act sooner with confidence.
              </p>

              <div className="pt-2">
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-4 min-h-[54px] px-6 rounded-[14px] border border-[#96c9ff]/30 bg-white/[0.08] hover:bg-[#1e7ef0]/25 hover:border-[#96c9ff]/55 text-sm font-bold text-white backdrop-blur-md transition-all"
                >
                  <span>Transform your fleet</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-3.5">
              {COMMAND_POINTS.map((item) => (
                <div
                  key={item.num}
                  className="p-6 sm:p-7 rounded-[20px] border border-[#b4d7ff]/15 bg-gradient-to-r from-white/[0.10] to-white/[0.045] backdrop-blur-md shadow-[0_18px_50px_rgba(0,10,29,0.18)] flex items-start gap-5 hover:-translate-x-1.5 hover:border-[#68b4ff]/40 transition-all"
                >
                  <span className="w-12 h-12 rounded-[14px] border border-[#70beff]/25 bg-[#237fe7]/15 text-[#72bdff] font-bold text-xs tracking-wider flex items-center justify-center shrink-0">
                    {item.num}
                  </span>
                  <div className="space-y-1.5">
                    <h3 className="font-display font-bold text-lg sm:text-xl text-white">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#e0ecf9]/75 leading-[1.65]">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Band 4: Interactive 3-Card Action Carousel (Image 3 Fixed) + Software-Only Modes */}
        <section className="w-full py-20 bg-white border-b border-slate-200/80">
          <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-8 space-y-16">
            <ActionCarousel />

            <div className="space-y-8 pt-6 border-t border-slate-100">
              <div className="text-center max-w-2xl mx-auto space-y-2">
                <div className="inline-flex px-3.5 py-1 rounded-full bg-blue-50 border border-blue-200/70 text-[10px] font-bold uppercase tracking-[0.14em] text-[#0b5fbd]">
                  Tracking Architecture
                </div>
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#112b48]">
                  Software-Only Endpoints for Every Role
                </h2>
                <p className="text-sm sm:text-base text-[#5d7188]">
                  Built to replace dedicated tracking boxes across India without losing route continuity
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {PLATFORM_MODES.map((m) => {
                  const Icon = m.Icon;
                  return (
                    <div
                      key={m.name}
                      className="p-5 rounded-2xl bg-gradient-to-b from-white to-[#f6f9fe] border border-slate-200/90 shadow-sm space-y-3 hover:border-[#1467e8]/30 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold tracking-[0.12em] uppercase text-[#EA580C]">
                          {m.tag}
                        </span>
                        <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#1467e8] flex items-center justify-center">
                          <Icon className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="font-display font-bold text-lg text-[#163451]">{m.name}</div>
                      <p className="text-xs sm:text-sm text-[#60738a] leading-relaxed">{m.detail}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Band 5: Deep Navy 8-Card Operational Tools Grid with Real Photos (Image 1 Fixed) */}
        <section id="operations" className="gy-features-bg w-full py-20 lg:py-24 text-white">
          <div className="relative z-10 w-full max-w-[1400px] mx-auto px-4 sm:px-8 space-y-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
              <div className="lg:col-span-7 space-y-3">
                <div className="inline-flex px-3 py-1.5 rounded-full bg-[#1467e8]/15 border border-[#84c6ff]/20 text-[10px] font-bold uppercase tracking-[0.14em] text-[#9fd1ff]">
                  One Connected Platform
                </div>
                <h2 className="font-display text-4xl sm:text-5xl font-bold tracking-tight leading-[1.04]">
                  Tools Built Around Daily Fleet Operations
                </h2>
              </div>
              <p className="lg:col-span-5 text-sm sm:text-base text-[#aebfd2] leading-[1.7]">
                Bring live location, driver shifts, route playback, geofences, and tenant roles
                together so teams act on a consistent operational picture.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {OPERATION_TOOLS.map((tool) => {
                const Icon = tool.Icon;
                return (
                  <div
                    key={tool.title}
                    className="group rounded-[22px] border border-white/10 bg-white/[0.055] backdrop-blur-md shadow-[0_18px_45px_rgba(0,8,24,0.20)] overflow-hidden flex flex-col hover:border-[#74bcff]/35 hover:bg-white/[0.085] hover:-translate-y-1.5 transition-all duration-300"
                  >
                    {/* Real 16:9 Editorial Image Strip + Floating White Icon Badge */}
                    <div className="relative h-44 bg-[#102842] overflow-hidden">
                      <img
                        src={tool.image}
                        alt={tool.title}
                        className="w-full h-full object-cover opacity-85 group-hover:opacity-100 group-hover:scale-105 transition-all duration-500"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-b from-[#031224]/10 to-[#071a31]/75"
                      />
                      <div className="absolute right-4 bottom-3.5 w-12 h-12 rounded-[14px] bg-white/95 border border-white shadow-[0_9px_24px_rgba(0,15,35,0.24)] flex items-center justify-center">
                        <Icon className="w-6 h-6 text-[#FF7A00]" />
                      </div>
                    </div>

                    <div className="p-5 flex-1 flex flex-col">
                      <div className="text-[10px] font-bold tracking-[0.13em] uppercase text-[#79bdff] mb-2">
                        {tool.category}
                      </div>
                      <h3 className="font-display font-bold text-xl text-white mb-2.5 leading-snug">
                        {tool.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#aebfd2] leading-relaxed mb-5">
                        {tool.desc}
                      </p>

                      <Link
                        href="/fleet"
                        className="mt-auto inline-flex items-center gap-2 text-xs font-bold text-[#8ecaff] hover:text-white transition-colors"
                      >
                        <span>Open live view</span>
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Band 6: Interactive Dispatch Workbench (Image 4 Replaced) */}
        <section id="workflow" className="gy-ai-bg w-full py-20 lg:py-28 border-b border-slate-200/70">
          <div className="relative z-10 w-full max-w-[1400px] mx-auto px-4 sm:px-8">
            <OperationsPreview />
          </div>
        </section>

        {/* Pricing Section */}
        <section id="pricing" className="w-full py-20 bg-white">
          <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-8 space-y-10">
            <div className="text-center max-w-xl mx-auto space-y-2">
              <div className="inline-flex px-3.5 py-1 rounded-full bg-orange-50 border border-orange-200 text-[10px] font-bold uppercase tracking-[0.14em] text-[#EA580C]">
                India SaaS Plans
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#112b48]">
                Pay per active vehicle, scale anytime
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 rounded-2xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <div className="text-sm font-bold text-slate-600">Starter</div>
                  <div className="font-display text-3xl font-bold text-[#102c4a]">
                    ₹0 <span className="text-sm font-normal text-slate-500">/ month</span>
                  </div>
                  <ul className="text-sm text-slate-600 space-y-2 pt-2">
                    <li>1 active vehicle phone beacon</li>
                    <li>Live map &amp; speed status</li>
                    <li>7-day route history</li>
                  </ul>
                </div>
                <Link
                  href="/signup"
                  className="w-full py-2.5 text-center text-sm font-semibold border border-slate-300 rounded-xl text-[#102c4a] bg-white hover:bg-slate-50"
                >
                  Start Free
                </Link>
              </div>

              <div className="p-6 rounded-2xl border-2 border-[#FF7A00] bg-white shadow-sm flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <div className="text-sm font-bold text-[#EA580C]">Fleet</div>
                  <div className="font-display text-3xl font-bold text-[#102c4a]">
                    ₹149 <span className="text-sm font-normal text-slate-500">/ vehicle / month</span>
                  </div>
                  <ul className="text-sm text-slate-600 space-y-2 pt-2">
                    <li>Unlimited vehicles</li>
                    <li>90-day route playback &amp; geofences</li>
                    <li>WhatsApp live-share links &amp; alerts</li>
                  </ul>
                </div>
                <Link
                  href="/signup"
                  className="w-full py-2.5 text-center text-sm font-semibold bg-[#FF7A00] hover:bg-[#EA580C] text-white rounded-xl"
                >
                  Create Fleet Account
                </Link>
              </div>

              <div className="p-6 rounded-2xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <div className="text-sm font-bold text-slate-600">Business &amp; Reseller</div>
                  <div className="font-display text-3xl font-bold text-[#102c4a]">
                    ₹1,999+ <span className="text-sm font-normal text-slate-500">/ month</span>
                  </div>
                  <ul className="text-sm text-slate-600 space-y-2 pt-2">
                    <li>Multi-branch Admin + Fleet logins</li>
                    <li>365-day trip &amp; compliance reports</li>
                    <li>UPI AutoPay &amp; GST invoicing</li>
                  </ul>
                </div>
                <Link
                  href="/login"
                  className="w-full py-2.5 text-center text-sm font-semibold border border-slate-300 rounded-xl text-[#102c4a] bg-white hover:bg-slate-50"
                >
                  App Login
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Band 7: Bottom CTA Banner + 4-Column Deep Navy Footer */}
      <div className="w-full bg-[#06142E] pt-12">
        <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-8 pb-12">
          <div className="rounded-2xl bg-gradient-to-r from-[#1877f2] via-[#0F3B82] to-[#0A2756] p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 border border-white/10">
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-sky-200">
                Move with Confidence
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Ready for a clearer view of your fleet?
              </h2>
              <p className="text-sm text-sky-100/85">
                Start with 1 free vehicle beacon or launch the live dispatch map right now.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-[#102c4a] font-bold text-sm hover:bg-slate-100 transition-colors"
              >
                <span>Create Free Account</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/fleet"
                className="px-5 py-3 rounded-xl border border-white/30 text-white font-bold text-sm hover:bg-white/10 transition-colors"
              >
                Open Live Map
              </Link>
            </div>
          </div>
        </div>

        <footer className="w-full border-t border-white/10 text-slate-300">
          <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-8 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
            <div className="lg:col-span-2 space-y-4">
              <BrandLogo pill size="md" />
              <p className="text-xs text-slate-400 leading-relaxed max-w-xs">
                Connected phone-based fleet intelligence for Indian transport operators, schools,
                delivery teams, and everyday vehicle owners.
              </p>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="font-display font-bold text-white text-sm">Platform</div>
              <div className="flex flex-col gap-2 text-slate-400">
                <a href="#advantages" className="hover:text-white">Real-Time Monitoring</a>
                <a href="#operations" className="hover:text-white">Driver Duty Mode</a>
                <a href="#workflow" className="hover:text-white">Route Playback</a>
                <Link href="/fleet" className="hover:text-white">Live Dispatch Map</Link>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="font-display font-bold text-white text-sm">Solutions</div>
              <div className="flex flex-col gap-2 text-slate-400">
                <a href="#operations" className="hover:text-white">Trucks &amp; Cargo</a>
                <a href="#operations" className="hover:text-white">School Transport</a>
                <a href="#operations" className="hover:text-white">Delivery Fleets</a>
                <a href="#pricing" className="hover:text-white">Subscription Plans</a>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="font-display font-bold text-white text-sm">Account &amp; Legal</div>
              <div className="flex flex-col gap-2 text-slate-400">
                <Link href="/login" className="hover:text-white">App Login</Link>
                <Link href="/signup" className="hover:text-white">Start Free</Link>
                <Link href="/privacy" className="hover:text-white">Privacy Policy</Link>
                <a href="mailto:abhipal85350@gmail.com" className="hover:text-white">
                  abhipal85350@gmail.com
                </a>
              </div>
            </div>
          </div>

          <div className="border-t border-white/10">
            <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
              <span>© {new Date().getFullYear()} GarunYaan. All rights reserved.</span>
              <span>Built for Indian Fleets • +91 9870962636</span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
