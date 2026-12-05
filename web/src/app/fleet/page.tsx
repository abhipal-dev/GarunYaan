import Link from 'next/link';
import LiveFleetMap from '@/components/LiveFleetMap';

export default function FleetPortalPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold">Fleet Vehicles</h1>
          <p className="text-xs text-slate-400">Live locations and recorded trip routes</p>
        </div>
        <Link href="/" className="text-xs text-orange-400 hover:underline">Live Map</Link>
      </div>
      <LiveFleetMap />
    </div>
  );
}
