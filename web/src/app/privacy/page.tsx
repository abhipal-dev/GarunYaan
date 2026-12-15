import { PublicSite } from '@/components/PublicSite';

export default function PrivacyPage() {
  return (
    <PublicSite>
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6 text-sm text-ink leading-relaxed">
        <h1 className="text-2xl font-bold text-ink">GarunYaan Privacy Policy</h1>
        <p className="text-xs text-subtle">Last updated: December 2026</p>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-ink">1. Location Data Collection</h2>
          <p>
            GarunYaan collects precise location data (including in the background when the app is
            minimized or the screen is off) while tracking is enabled on the paired phone. Stop tracking
            ends collection immediately. Previously saved points can still sync later.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-ink">2. How Data Is Used</h2>
          <p>
            Coordinates, speed, heading, and device health metrics (such as battery level and mock
            location status) are stored in the local demo for authorized fleet, partner and platform
            accounts. Map tiles are requested from OpenStreetMap, which can reveal the area being
            viewed.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-ink">3. Data Retention &amp; Contact</h2>
          <p>
            The local demo keeps up to 2,000 route points per vehicle. The phone queues unsent positions
            in SQLite. Forgetting the vehicle clears local fixes. For account deletion or privacy
            questions, contact{' '}
            <a href="mailto:abhipal85350@gmail.com" className="text-[#EA580C] underline">
              abhipal85350@gmail.com
            </a>
            .
          </p>
        </section>
      </main>
    </PublicSite>
  );
}
