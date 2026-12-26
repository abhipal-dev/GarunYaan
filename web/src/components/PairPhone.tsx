'use client';
import { confirmChange } from '@/components/ui/RecordDrawer';

import { useEffect, useState } from 'react';
import { Smartphone } from 'lucide-react';
import { API_BASE, apiFetch } from '@/lib/session';

export function PairPhone({
  id,
  paired = false,
  onChange,
}: {
  id: string;
  paired?: boolean;
  onChange?: () => void;
}) {
  const [pair, setPair] = useState<{ code: string; expires: number }>();
  const [message, setMessage] = useState('');
  const [seconds, setSeconds] = useState(0);
  useEffect(() => setConnected(paired), [paired]);
  useEffect(() => {
    if (!pair) return;
    const tick = () => setSeconds(Math.max(0, Math.ceil((pair.expires - Date.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [pair]);
  const [busy, setBusy] = useState(false);
  const [connected, setConnected] = useState(paired);
  useEffect(() => {
    if (!pair) return;
    const timer = setTimeout(() => setPair(undefined), pair.expires - Date.now());
    return () => clearTimeout(timer);
  }, [pair]);

  async function change(remove: boolean) {
    if (remove && !(await confirmChange('Revoke phone access and cancel pending codes?'))) return;
    if (
      !remove &&
      connected &&
      !(await confirmChange('Pairing another phone will replace this device. Continue?'))
    )
      return;
    setBusy(true);
    setMessage('');
    try {
      const response = await apiFetch(API_BASE + '/v1/vehicles/' + id + '/pairing', {
        method: remove ? 'DELETE' : 'POST',
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setPair(remove ? undefined : result);
      if (remove) {
        setConnected(false);
        setMessage('Access revoked');
        onChange?.();
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Connection failed');
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!pair) return;
    const timer = setInterval(async () => {
      try {
        const res = await apiFetch(API_BASE + '/v1/vehicles/' + id + '/pairing');
        if (!res.ok) return;
        const state = await res.json();
        if (!state.pending) {
          setConnected(state.paired);
          onChange?.();
          setPair(undefined);
          setMessage(state.paired ? 'Phone paired' : 'Code expired');
        }
      } catch {
        /* Keep the expiry timer running offline. */
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [id, pair]);

  return (
    <div className="text-xs space-y-1" onClick={(e) => e.stopPropagation()}>
      {pair && (
        <div className="inline-flex items-center gap-2 rounded-lg bg-tint px-2 py-1 text-primary">
          <strong className="text-sm tracking-widest tabular-nums">{pair.code}</strong>
          <p>
            Beacon · {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
          </p>
          <button
            type="button"
            className="font-semibold underline"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(pair.code);
                setMessage('Code copied');
              } catch {
                setMessage('Select the code to copy it.');
              }
            }}
          >
            {message === 'Code copied' ? 'Copied' : 'Copy code'}
          </button>
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        <button
          disabled={busy}
          type="button"
          onClick={() => change(false)}
          className="inline-flex items-center gap-1 text-primary font-semibold"
        >
          <Smartphone size={14} />
          {pair ? 'New code' : connected ? 'Replace phone' : 'Pair phone'}
        </button>
        {(connected || pair) && <details><summary className="cursor-pointer" aria-label="Pairing actions">More</summary><button disabled={busy} type="button" onClick={() => change(true)} className="text-rose-700">
          Revoke
        </button></details>}
      </div>
      {message && message !== 'Code copied' && <span role="status">{message}</span>}
    </div>
  );
}
