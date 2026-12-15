import { BrandLogo } from '@/components/BrandLogo';

export default function PublicShareTrackPage() {
  return (
    <main className="min-h-screen bg-[#06142f] text-slate-100 p-8">
      <BrandLogo dark size="lg" />
      <h1 className="mt-8 text-xl font-bold">Live Share</h1>
      <p className="mt-2 text-slate-300">Public tracking is unavailable in this local demo.</p>
    </main>
  );
}
