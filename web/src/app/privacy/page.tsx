import Link from 'next/link';
import { BrandLogo } from '@/components/BrandLogo';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-white text-[#0B1633]">
      <header className="border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/">
            <BrandLogo />
          </Link>
          <Link href="/" className="text-sm font-medium text-slate-600 hover:text-[#0B1633]">
            Home
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6 text-sm text-slate-700 leading-relaxed">
        <h1 className="text-2xl font-bold text-[#0B1633]">GarunYaan Privacy Policy</h1>
        <p className="text-xs text-slate-500">Last updated: December 2026</p>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-[#0B1633]">1. Location Data Collection</h2>
          <p>
            GarunYaan collects precise location data (including in the background when the app is
            minimized or the screen is off) strictly while a paired driver or vehicle phone is set to
            <strong> On Duty</strong>. Location tracking stops when the user switches to
            <strong> Off Duty</strong>.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-[#0B1633]">2. How Data Is Used</h2>
          <p>
            Coordinates, speed, heading, and device health metrics (such as battery level and mock
            location status) are transmitted exclusively to the authorized fleet organization paired
            with the vehicle to display live map locations, trip routes, and geofence alerts.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-[#0B1633]">3. Data Retention &amp; Contact</h2>
          <p>
            Route history is retained according to the organization&apos;s active subscription tier.
            For account deletion or privacy questions, contact{' '}
            <a href="mailto:abhipal85350@gmail.com" className="text-[#EA580C] underline">
              abhipal85350@gmail.com
            </a>.
          </p>
        </section>
      </main>
    </div>
  );
}
