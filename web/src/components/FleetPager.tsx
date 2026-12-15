'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export function useFleetPage<T>(items: T[], label: string, defaultSize = 4) {
  const [index, setIndex] = useState(0);
  const [size, setSize] = useState(defaultSize);
  const pages = Math.max(1, Math.ceil(items.length / size));
  const page = Math.min(index, pages - 1);
  const start = page * size;
  const button = 'p-1.5 rounded-md border border-line hover:bg-tint disabled:opacity-35 disabled:cursor-default';
  return {
    rows: items.slice(start, start + size),
    reset: () => setIndex(0),
    reveal: (row: number) => setIndex(Math.floor(Math.max(0, row) / size)),
    controls: items.length > 0 && (
      <nav aria-label={label} className="flex flex-wrap items-center gap-2 text-xs text-subtle pt-3 border-t border-line">
        <span className="mr-auto tabular-nums">{start + 1}–{Math.min(items.length, start + size)} of {items.length}</span>
        <select aria-label={label + ' page size'} value={size} onChange={e => { setSize(Number(e.target.value)); setIndex(0); }}
          className="rounded-md border border-line py-1.5 bg-surface">
          {[2,4,8,16].map(n => <option value={n} key={n}>{n} / page</option>)}
        </select>
        <button className={button} aria-label="Previous page" disabled={!page} onClick={() => setIndex(page - 1)}><ChevronLeft size={15}/></button>
        <span>{page + 1} / {pages}</span>
        <button className={button} aria-label="Next page" disabled={page + 1 >= pages} onClick={() => setIndex(page + 1)}><ChevronRight size={15}/></button>
      </nav>
    ),
  };
}
