'use client';

import { useEffect } from 'react';
import { CircleAlert, CheckCircle2, X } from 'lucide-react';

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
  return (
    <div className="min-h-screen bg-canvas" role="status">
      <div className="h-16 bg-slate-900" />
      <span className="sr-only">Loading workspace</span>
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
