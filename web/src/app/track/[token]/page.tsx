import LiveFleetMap from '@/components/LiveFleetMap';

export default async function PublicShareTrackPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-6 max-w-6xl mx-auto space-y-4">
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div>
          <h1 className="text-lg font-bold">
            Garun<span className="text-orange-500">Yaan</span> Live Share
          </h1>
          <p className="text-xs text-slate-400 font-mono">Share Token: {token}</p>
        </div>
      </div>
      <LiveFleetMap />
    </div>
  );
}
