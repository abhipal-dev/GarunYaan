import Link from 'next/link';
import LiveFleetMap from '@/components/LiveFleetMap';

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-slate-800 bg-slate-950/90 px-6 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <span className="font-extrabold text-lg tracking-tight text-white">
            Garun<span className="text-orange-500">Yaan</span>
          </span>
        </div>

        <nav className="flex items-center gap-4 text-xs font-semibold text-slate-300">
          <Link href="/" className="text-orange-400">Live Map</Link>
          <Link href="/fleet" className="hover:text-white">Fleet</Link>
        </nav>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6">
        <LiveFleetMap />
      </main>
    </div>
  );
}
