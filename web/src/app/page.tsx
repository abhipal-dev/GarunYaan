import Link from 'next/link';
import { BrandLogo } from '@/components/BrandLogo';

const DASHBOARD_ROWS = [
  {
    reg: 'UP-80-GY-1042',
    vehicle: 'Tata Ace · Agra - Mathura',
    driver: 'Rajesh Kumar',
    speed: '58 km/h',
    battery: '86%',
    status: 'Moving',
  },
  {
    reg: 'DL-01-GY-8891',
    vehicle: 'Cargo Van · NH-19',
    driver: 'Amit Verma',
    speed: '54 km/h',
    battery: '72%',
    status: 'Moving',
  },
  {
    reg: 'RJ-14-GY-3310',
    vehicle: 'Staff Shuttle · Jaipur Hub',
    driver: 'Suresh Meena',
    speed: '0 km/h',
    battery: '94%',
    status: 'Idle',
  },
];

const CORE_FEATURES = [
  {
    title: '24x7 Live Location',
    desc: 'Follow active vehicles on a live map with current speed, compass heading, and last ping timestamp across web and mobile.',
  },
  {
    title: 'Route History & Playback',
    desc: 'Inspect full trip paths, stops, and distance covered with automatic filtering for GPS jumps and noisy cell-tower fixes.',
  },
  {
    title: 'Geo-Fence Boundary Alerts',
    desc: 'Mark depots, warehouses, or school gates and receive instant notifications when a vehicle enters or exits the zone.',
  },
  {
    title: 'Phone-as-Tracker (No Wiring)',
    desc: 'Runs as a background service on any Android phone and buffers coordinates offline in SQLite when highways lose 4G signal.',
  },
  {
    title: 'Driver Duty & Device Health',
    desc: 'Track On-Duty / Off-Duty shifts along with battery percentage, charging status, GPS lock, and mock-location flags.',
  },
  {
    title: 'WhatsApp Live Share Links',
    desc: 'Generate an expiring live tracking link so customers, brokers, or parents can view an active trip without logging in.',
  },
];

const INDUSTRIES = [
  {
    name: 'Trucks & Cargo Logistics',
    detail: 'Tempos, Tata Ace, 6–12 wheelers, and intercity return-load fleets without hardware downtime.',
  },
  {
    name: 'School Buses & Vans',
    detail: 'Morning and afternoon route visibility with geofence arrival alerts and parent share links.',
  },
  {
    name: 'Cabs & Staff Transport',
    detail: 'Shift-based tracking that stops when drivers tap Off Duty, protecting personal privacy off-shift.',
  },
  {
    name: 'Last-Mile Delivery Fleets',
    detail: 'Monitor two-wheelers, EV three-wheelers, and city distribution vans from one fleet screen.',
  },
  {
    name: 'Rental & Leasing Assets',
    detail: 'Verify daily mileage, zone boundaries, and route history across self-drive or commercial rentals.',
  },
  {
    name: 'Construction & Site Vehicles',
    detail: 'Track tippers, water tankers, and site pickups moving across temporary project locations.',
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen w-full flex flex-col bg-white text-[#0B1633]">
      {/* Full-width sticky navbar */}
      <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="shrink-0 flex items-center">
            <BrandLogo heightClass="h-9 sm:h-10" />
          </Link>

          <nav className="hidden lg:flex items-center gap-8 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-[#0B1633] transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[#0B1633] transition-colors">
              How it works
            </a>
            <a href="#industries" className="hover:text-[#0B1633] transition-colors">
              Industries
            </a>
            <a href="#pricing" className="hover:text-[#0B1633] transition-colors">
              Pricing
            </a>
            <Link href="/fleet" className="hover:text-[#0B1633] transition-colors">
              Live Map
            </Link>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/login"
              className="px-4 py-2 text-sm font-semibold text-[#0B1633] border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="px-4 py-2 text-sm font-semibold text-white bg-[#FF7A00] hover:bg-[#EA580C] rounded-lg transition-colors"
            >
              Start Free
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full">
        {/* Full-Page Hero Section */}
        <section className="w-full min-h-[calc(100vh-64px)] flex items-center border-b border-slate-200 bg-slate-50">
          <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 py-10 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-md bg-orange-50 border border-orange-200 text-xs font-semibold text-[#EA580C]">
                <img
                  src="/images/garunyaan-icon.png"
                  alt=""
                  className="w-4 h-4 rounded-sm object-cover"
                />
                <span>India Vehicle &amp; Fleet Tracking — Zero GPS Hardware</span>
              </div>

              <h1 className="text-4xl sm:text-5xl xl:text-[54px] font-extrabold tracking-tight text-[#0B1633] leading-[1.1]">
                Track every vehicle live using just the driver&apos;s phone.
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
                Skip hardware costs, SIM recharges, and mechanic wiring. Install GarunYaan on any
                Android phone, pair it to a vehicle in 30 seconds, and monitor live locations,
                trip routes, speed, and battery health from your dashboard.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/signup"
                  className="px-6 py-3.5 text-sm font-semibold text-white bg-[#FF7A00] hover:bg-[#EA580C] rounded-lg transition-colors"
                >
                  Create Free Account
                </Link>
                <Link
                  href="/login"
                  className="px-6 py-3.5 text-sm font-semibold text-[#0B1633] bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Log in to Dashboard
                </Link>
                <Link
                  href="/fleet"
                  className="px-4 py-3.5 text-sm font-semibold text-[#EA580C] hover:underline"
                >
                  Open Live Demo Map
                </Link>
              </div>

              <div className="pt-4 border-t border-slate-200 grid grid-cols-3 gap-4 text-xs text-slate-600">
                <div>
                  <div className="font-bold text-sm text-[#0B1633]">Zero Hardware</div>
                  <div>Works on 4G Android phones</div>
                </div>
                <div>
                  <div className="font-bold text-sm text-[#0B1633]">Multi-Level</div>
                  <div>Root, Admin, Fleet &amp; Driver</div>
                </div>
                <div>
                  <div className="font-bold text-sm text-[#0B1633]">Offline Buffer</div>
                  <div>Syncs automatically on 4G</div>
                </div>
              </div>
            </div>

            {/* Right Live Tracking GIF + Vehicle Feed */}
            <div className="lg:col-span-6">
              <div className="bg-white border border-slate-200 rounded-xl shadow-md overflow-hidden">
                <div className="px-5 py-3 border-b border-slate-200 bg-[#0B1633] text-white flex items-center justify-between">
                  <div className="text-xs font-semibold">
                    Live Telemetry Preview · Agra Logistics
                  </div>
                  <Link
                    href="/fleet"
                    className="text-xs font-semibold text-[#FFB020] hover:underline"
                  >
                    Launch Full Map
                  </Link>
                </div>

                {/* Animated GIF showing live vehicle moving on route */}
                <div className="bg-slate-950 border-b border-slate-800">
                  <img
                    src="/images/live-tracking-demo.gif"
                    alt="GarunYaan live vehicle tracking animation on NH-19"
                    className="w-full h-auto block"
                  />
                </div>

                {/* Vehicle Status Table */}
                <div className="divide-y divide-slate-100">
                  {DASHBOARD_ROWS.map((row) => (
                    <div
                      key={row.reg}
                      className="px-5 py-2.5 flex items-center justify-between gap-4 text-sm"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[#0B1633]">{row.reg}</div>
                        <div className="text-xs text-slate-500 truncate">
                          {row.vehicle} · {row.driver}
                        </div>
                      </div>
                      <div className="flex items-center gap-4 shrink-0 text-right">
                        <div>
                          <div className="font-mono text-xs font-bold text-[#0B1633]">
                            {row.speed}
                          </div>
                          <div className="text-xs text-slate-500">Bat {row.battery}</div>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded text-xs font-semibold ${
                            row.status === 'Moving'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-700 border border-slate-200'
                          }`}
                        >
                          {row.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Real-World Fleet Visuals Band */}
        <section className="w-full py-14 sm:py-16 bg-white border-b border-slate-200">
          <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
              <img
                src="/images/fleet-hub.jpg"
                alt="Indian commercial delivery hub with fleet vehicles and supervisor"
                className="w-full h-64 sm:h-72 object-cover"
              />
              <div className="p-5 space-y-1.5">
                <h3 className="text-base font-bold text-[#0B1633]">
                  Ready at morning dispatch — no mechanic required
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Supervisors pair any driver phone or spare cab phone directly at the loading bay
                  with a 6-digit PIN—zero dashboard disassembly or device installation wait.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
              <img
                src="/images/dashboard-phone.jpg"
                alt="Smartphone mounted on Indian commercial truck dashboard streaming GPS route"
                className="w-full h-64 sm:h-72 object-cover"
              />
              <div className="p-5 space-y-1.5">
                <h3 className="text-base font-bold text-[#0B1633]">
                  Built for Indian highways and budget Android phones
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Captures GPS reliably in the background while on duty, queues coordinates locally
                  through 2G/tunnel dead zones, and syncs the full route automatically.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works + Animated Pairing Flow */}
        <section id="how-it-works" className="w-full py-16 sm:py-20 bg-slate-50 border-b border-slate-200">
          <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 space-y-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-5 space-y-4">
                <div className="text-xs font-mono font-bold uppercase tracking-wider text-[#EA580C]">
                  Setup in 30 Seconds
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1633]">
                  How a phone becomes your vehicle tracker
                </h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  No OBD dongle, no separate tracker SIM bill. Drivers stay in control with a clear
                  On-Duty / Off-Duty switch inside the GarunYaan app.
                </p>

                <div className="space-y-3 pt-2">
                  <div className="p-4 rounded-lg border border-slate-200 bg-white">
                    <div className="text-xs font-mono font-bold text-[#EA580C]">01 · ADD VEHICLE</div>
                    <div className="text-sm font-semibold text-[#0B1633] mt-0.5">
                      Create vehicle in web dashboard and get a 6-digit PIN
                    </div>
                  </div>
                  <div className="p-4 rounded-lg border border-slate-200 bg-white">
                    <div className="text-xs font-mono font-bold text-[#EA580C]">02 · START SHIFT</div>
                    <div className="text-sm font-semibold text-[#0B1633] mt-0.5">
                      Driver enters PIN in GarunYaan app and taps Start Shift
                    </div>
                  </div>
                  <div className="p-4 rounded-lg border border-slate-200 bg-white">
                    <div className="text-xs font-mono font-bold text-[#EA580C]">03 · WATCH LIVE</div>
                    <div className="text-sm font-semibold text-[#0B1633] mt-0.5">
                      Live route, speed, and WhatsApp share link update immediately
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                  <img
                    src="/images/phone-pairing-demo.gif"
                    alt="Animated workflow: Web dashboard PIN to Driver phone to Office live map"
                    className="w-full h-auto block"
                  />
                </div>
              </div>
            </div>

            {/* Multi-Tenant Role Hierarchy */}
            <div className="p-6 rounded-xl border border-slate-200 bg-white grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div>
                <div className="text-xs font-mono font-bold text-slate-500">ROOT</div>
                <div className="font-bold text-sm text-[#0B1633] mt-1">Platform Owner</div>
                <p className="text-xs text-slate-600 mt-1">
                  Global subscription plans, tenant provisioning, and ingestion health.
                </p>
              </div>
              <div>
                <div className="text-xs font-mono font-bold text-slate-500">ADMIN</div>
                <div className="font-bold text-sm text-[#0B1633] mt-1">Company / Reseller</div>
                <p className="text-xs text-slate-600 mt-1">
                  Manages multiple branch fleets, billing seats, and manager permissions.
                </p>
              </div>
              <div>
                <div className="text-xs font-mono font-bold text-slate-500">FLEET</div>
                <div className="font-bold text-sm text-[#0B1633] mt-1">Fleet Manager</div>
                <p className="text-xs text-slate-600 mt-1">
                  Monitors live map, pairs vehicles, sets geofences, and exports trip logs.
                </p>
              </div>
              <div>
                <div className="text-xs font-mono font-bold text-slate-500">USER</div>
                <div className="font-bold text-sm text-[#0B1633] mt-1">Driver / Vehicle Owner</div>
                <p className="text-xs text-slate-600 mt-1">
                  Streams On-Duty GPS from mobile or views assigned vehicle locations.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Core Features Grid */}
        <section id="features" className="w-full py-16 sm:py-20 bg-white border-b border-slate-200">
          <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 space-y-10">
            <div className="max-w-2xl space-y-2">
              <div className="text-xs font-mono font-bold uppercase tracking-wider text-[#EA580C]">
                Platform Capabilities
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1633]">
                Everything you expect from a GPS platform—without buying trackers
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {CORE_FEATURES.map((item, idx) => (
                <div
                  key={item.title}
                  className="p-6 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2.5"
                >
                  <div className="text-xs font-mono font-bold text-[#EA580C]">
                    0{idx + 1}
                  </div>
                  <h3 className="text-base font-bold text-[#0B1633]">{item.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Industries Band */}
        <section id="industries" className="w-full py-16 sm:py-20 bg-[#0B1633] text-white">
          <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 space-y-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="max-w-2xl space-y-2">
                <div className="text-xs font-mono font-bold uppercase tracking-wider text-[#FF7A00]">
                  Built for Indian Operations
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold">
                  One platform across commercial trucks, vans, cabs, and school transport
                </h2>
              </div>
              <Link
                href="/signup"
                className="px-5 py-2.5 rounded-lg bg-[#FF7A00] hover:bg-[#EA580C] text-sm font-semibold text-white self-start md:self-auto"
              >
                Start Free Trial
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {INDUSTRIES.map((ind) => (
                <div
                  key={ind.name}
                  className="p-6 rounded-xl border border-slate-700/80 bg-slate-900/60 space-y-2"
                >
                  <h3 className="text-base font-bold text-white">{ind.name}</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">{ind.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section id="pricing" className="w-full py-16 sm:py-20 bg-slate-50">
          <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 space-y-10">
            <div className="max-w-xl space-y-2">
              <div className="text-xs font-mono font-bold uppercase tracking-wider text-[#EA580C]">
                Subscription Plans
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1633]">
                Pay per active vehicle, scale anytime
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 rounded-xl border border-slate-200 bg-white flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <div className="text-sm font-semibold text-slate-600">Starter</div>
                  <div className="text-3xl font-extrabold text-[#0B1633]">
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
                  className="w-full py-2.5 text-center text-sm font-semibold border border-slate-300 rounded-lg text-[#0B1633] hover:bg-slate-50"
                >
                  Start Free
                </Link>
              </div>

              <div className="p-6 rounded-xl border-2 border-[#FF7A00] bg-white flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <div className="text-sm font-semibold text-[#EA580C]">Fleet</div>
                  <div className="text-3xl font-extrabold text-[#0B1633]">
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
                  className="w-full py-2.5 text-center text-sm font-semibold bg-[#FF7A00] hover:bg-[#EA580C] text-white rounded-lg"
                >
                  Create Fleet Account
                </Link>
              </div>

              <div className="p-6 rounded-xl border border-slate-200 bg-white flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <div className="text-sm font-semibold text-slate-600">Business &amp; Reseller</div>
                  <div className="text-3xl font-extrabold text-[#0B1633]">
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
                  className="w-full py-2.5 text-center text-sm font-semibold border border-slate-300 rounded-lg text-[#0B1633] hover:bg-slate-50"
                >
                  Account Login
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Full-Width Footer */}
      <footer className="w-full bg-[#0B1633] text-slate-300 border-t border-slate-800">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-3">
            <BrandLogo dark heightClass="h-10" />
            <p className="text-xs text-slate-400 leading-relaxed max-w-xs">
              Hardware-free vehicle tracking built for Indian transport operators, fleets, and
              everyday vehicle owners.
            </p>
          </div>

          <div className="space-y-2 text-xs">
            <div className="font-bold text-white uppercase tracking-wider">Platform</div>
            <div className="flex flex-col gap-1.5 text-slate-400">
              <a href="#features" className="hover:text-white">Features</a>
              <a href="#how-it-works" className="hover:text-white">How it works</a>
              <a href="#industries" className="hover:text-white">Industries</a>
              <a href="#pricing" className="hover:text-white">Pricing</a>
              <Link href="/fleet" className="hover:text-white">Live Demo Map</Link>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="font-bold text-white uppercase tracking-wider">Account &amp; Legal</div>
            <div className="flex flex-col gap-1.5 text-slate-400">
              <Link href="/login" className="hover:text-white">Log in</Link>
              <Link href="/signup" className="hover:text-white">Create Free Account</Link>
              <Link href="/privacy" className="hover:text-white">Privacy Policy</Link>
              <a href="mailto:abhipal85350@gmail.com" className="hover:text-white">
                abhipal85350@gmail.com
              </a>
            </div>
          </div>
        </div>
        <div className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} GarunYaan. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
