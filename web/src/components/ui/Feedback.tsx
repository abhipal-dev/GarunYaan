'use client';

import { useEffect, useState } from 'react';
import { CircleAlert, CheckCircle2, X, Loader2 } from 'lucide-react';

export function Toast({
  notice,
  dismiss,
}: {
  notice: { text: string; isError: boolean };
  dismiss: () => void;
}) {
  useEffect(() => {
    if (notice.isError) return;
    const timer = setTimeout(dismiss, 5000);
    return () => clearTimeout(timer);
  }, [notice, dismiss]);
  const Icon = notice.isError ? CircleAlert : CheckCircle2;
  return (
    <div
      role={notice.isError ? 'alert' : 'status'}
      className="fixed z-[11000] bottom-5 end-4 flex items-center gap-3 p-4 bg-surface text-ink text-sm border border-line rounded-xl shadow-xl max-w-[min(420px,92vw)]"
    >
      <Icon
        className="shrink-0"
        color={notice.isError ? 'var(--danger)' : 'var(--success)'}
        size={19}
      />
      <span>{notice.text}</span>
      <button aria-label="Dismiss" onClick={dismiss}>
        <X size={16} />
      </button>
    </div>
  );
}

export function LoadingWorkspace() {
  const [elapsedSec, setElapsedSec] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen bg-canvas" role="status">
      <div className="h-16 bg-slate-900 flex items-center px-6 text-white text-sm font-bold">
        GarunYaan
      </div>
      <span className="sr-only">Loading workspace</span>
      {elapsedSec >= 3 && (
        <div className="max-w-md mx-auto mt-8 px-4">
          <div className="rounded-2xl bg-surface border border-line p-5 shadow-sm space-y-3 text-xs">
            <div className="flex items-center gap-2.5 text-sm font-bold text-ink">
              <Loader2 size={17} className="animate-spin text-primary shrink-0" />
              <span>Preparing your workspace...</span>
            </div>
            <div className="space-y-1.5 text-subtle">
              <div className="flex items-center gap-2 text-emerald-700 font-medium">
                <span>✓</span> Web interface ready
              </div>
              <div className="flex items-center gap-2 text-ink">
                <span>{elapsedSec >= 12 ? '●' : '○'}</span>
                <span>
                  {elapsedSec >= 12
                    ? 'Waking tracking server (free tier may take up to ~50s after idle)...'
                    : 'Connecting to tracking server...'}
                </span>
              </div>
            </div>
            {elapsedSec >= 60 && (
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-3 py-1.5 rounded-lg bg-primary text-on-primary font-semibold cursor-pointer"
              >
                Retry connection
              </button>
            )}
          </div>
        </div>
      )}
      <div className="p-6 space-y-5 animate-pulse">
        <div className="w-48 rounded-lg h-8 bg-elevated" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="panel h-32" />
          ))}
        </div>
        <div className="panel h-80" />
      </div>
    </div>
  );
}

export function useModalFocus(open: boolean) {
  useEffect(() => {
    if (!open) return;
    const modal = document.querySelector<HTMLElement>('[aria-modal=true][role=dialog]');
    if (!modal) return;
    const previous = document.activeElement;
    const elements = () =>
      Array.from(
        modal.querySelectorAll<HTMLElement>(
          'button:not(:disabled),input:not(:disabled),select:not(:disabled),a[href],textarea'
        )
      ).filter((node) => node.getClientRects().length);
    elements()[0]?.focus();
    function trap(e: KeyboardEvent) {
      if (e.key !== 'Tab' || document.querySelector('dialog[open]')) return;
      const options = elements();
      const first = options[0],
        last = options.at(-1);
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    }
    document.addEventListener('keydown', trap);
    return () => {
      document.removeEventListener('keydown', trap);
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [open]);
}
