'use client';

import React, { useState } from 'react';

export interface BillingPoint {
  label: string;
  totalInr: number;
  paidInr: number;
  outstandingInr: number;
}

const DATA_7D: BillingPoint[] = [
  { label: '01 Dec', totalInr: 6200, paidInr: 4900, outstandingInr: 1300 },
  { label: '02 Dec', totalInr: 7400, paidInr: 5800, outstandingInr: 1600 },
  { label: '03 Dec', totalInr: 8100, paidInr: 6500, outstandingInr: 1600 },
  { label: '04 Dec', totalInr: 9800, paidInr: 8100, outstandingInr: 1700 },
  { label: '05 Dec', totalInr: 8900, paidInr: 7200, outstandingInr: 1700 },
  { label: '06 Dec', totalInr: 11200, paidInr: 9400, outstandingInr: 1800 },
  { label: '07 Dec', totalInr: 12400, paidInr: 10300, outstandingInr: 2100 },
];

const DATA_MONTHLY: BillingPoint[] = [
  { label: 'Sep 2026', totalInr: 24500, paidInr: 22100, outstandingInr: 2400 },
  { label: 'Oct 2026', totalInr: 31200, paidInr: 28900, outstandingInr: 2300 },
  { label: 'Nov 2026', totalInr: 36800, paidInr: 34200, outstandingInr: 2600 },
  { label: 'Dec 2026', totalInr: 42400, paidInr: 38900, outstandingInr: 3500 },
];

/** Converts coordinates into a smooth horizontal cubic Bezier SVG path. */
function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x},${points[0].y}`;

  let path = `M ${points[0].x},${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const cur = points[i];
    const next = points[i + 1];
    const midX = (cur.x + next.x) / 2;
    path += ` C ${midX},${cur.y} ${midX},${next.y} ${next.x},${next.y}`;
  }
  return path;
}

export function BillingLineChart() {
  const [range, setRange] = useState<'7d' | 'monthly'>('7d');
  const [activeIdx, setActiveIdx] = useState<number>(5);
  const [showSeries, setShowSeries] = useState({
    total: true,
    paid: true,
    outstanding: true,
  });

  const series = range === '7d' ? DATA_7D : DATA_MONTHLY;
  const clampedIdx = Math.min(activeIdx, series.length - 1);
  const activePoint = series[clampedIdx];

  const maxVal = range === '7d' ? 14000 : 48000;
  const yTicks =
    range === '7d'
      ? ['₹14k', '₹10.5k', '₹7k', '₹3.5k', '₹0']
      : ['₹48k', '₹36k', '₹24k', '₹12k', '₹0'];

  const totalPeriodBilled = series.reduce((s, r) => s + r.totalInr, 0);
  const totalPeriodPaid = series.reduce((s, r) => s + r.paidInr, 0);
  const totalPeriodPending = series.reduce((s, r) => s + r.outstandingInr, 0);
  const collectionPct = Math.round((totalPeriodPaid / Math.max(1, totalPeriodBilled)) * 100);

  // Normalized 0..100 SVG space inside the plot box
  const getX = (idx: number) =>
    series.length === 1 ? 50 : 6 + (idx / (series.length - 1)) * 88;
  const getY = (val: number) => 94 - Math.min(86, (val / maxVal) * 84);

  const totalPts = series.map((r, i) => ({ x: getX(i), y: getY(r.totalInr) }));
  const paidPts = series.map((r, i) => ({ x: getX(i), y: getY(r.paidInr) }));
  const outPts = series.map((r, i) => ({ x: getX(i), y: getY(r.outstandingInr) }));

  const totalLine = buildSmoothPath(totalPts);
  const paidLine = buildSmoothPath(paidPts);
  const outLine = buildSmoothPath(outPts);

  const totalArea = `${totalLine} L ${getX(series.length - 1)},100 L ${getX(0)},100 Z`;
  const paidArea = `${paidLine} L ${getX(series.length - 1)},100 L ${getX(0)},100 Z`;

  const toggleSeries = (key: 'total' | 'paid' | 'outstanding') => {
    setShowSeries((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (!next.total && !next.paid && !next.outstanding) return prev;
      return next;
    });
  };

  const tooltipAlignRight = clampedIdx >= series.length - 2;
  const xPercent = getX(clampedIdx);

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display font-bold text-lg text-[#102c4a]">
              Billing &amp; Payment Collection
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-700">
              {collectionPct}% Collected
            </span>
          </div>

          {/* Period Totals Summary Strip */}
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500" style={{ gap: '16px' }}>
            <span>
              Billed:{' '}
              <strong className="gy-ui-num text-[#102c4a]">
                ₹{totalPeriodBilled.toLocaleString('en-IN')}
              </strong>
            </span>
            <span className="text-slate-300">|</span>
            <span>
              Paid:{' '}
              <strong className="gy-ui-num text-emerald-700">
                ₹{totalPeriodPaid.toLocaleString('en-IN')}
              </strong>
            </span>
            <span className="text-slate-300">|</span>
            <span>
              Outstanding:{' '}
              <strong className="gy-ui-num text-[#EA580C]">
                ₹{totalPeriodPending.toLocaleString('en-IN')}
              </strong>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Interactive Legend Chips */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => toggleSeries('total')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                showSeries.total
                  ? 'bg-blue-50/70 border-blue-200 text-[#102c4a]'
                  : 'bg-slate-50 border-slate-200 text-slate-400'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full bg-[#1467e8]" />
              <span>Total</span>
            </button>
            <button
              type="button"
              onClick={() => toggleSeries('paid')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                showSeries.paid
                  ? 'bg-emerald-50/70 border-emerald-200 text-[#102c4a]'
                  : 'bg-slate-50 border-slate-200 text-slate-400'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span>Paid</span>
            </button>
            <button
              type="button"
              onClick={() => toggleSeries('outstanding')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                showSeries.outstanding
                  ? 'bg-orange-50/70 border-orange-200 text-[#102c4a]'
                  : 'bg-slate-50 border-slate-200 text-slate-400'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full bg-[#FF7A00]" />
              <span>Outstanding</span>
            </button>
          </div>

          {/* Date Range Segmented Pill */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setRange('7d');
                setActiveIdx(5);
              }}
              className={`px-3 py-1 rounded-lg cursor-pointer transition-all ${
                range === '7d' ? 'bg-white text-[#102c4a] shadow-xs' : 'text-slate-600'
              }`}
            >
              01–07 Dec
            </button>
            <button
              type="button"
              onClick={() => {
                setRange('monthly');
                setActiveIdx(3);
              }}
              className={`px-3 py-1 rounded-lg cursor-pointer transition-all ${
                range === 'monthly' ? 'bg-white text-[#102c4a] shadow-xs' : 'text-slate-600'
              }`}
            >
              Monthly
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Smooth Chart Body — explicit 220px height prevents SVG aspect stretching */}
      <div className="flex gap-3 pt-1">
        {/* Left Y-Axis Scale */}
        <div
          style={{ height: '220px' }}
          className="w-12 flex flex-col justify-between text-right text-[11px] font-medium text-slate-400 select-none shrink-0"
        >
          {yTicks.map((tick) => (
            <span key={tick}>{tick}</span>
          ))}
        </div>

        {/* Plot Canvas + X-Axis Labels */}
        <div className="flex-1 flex flex-col min-w-0">
          <div
            style={{ height: '220px' }}
            className="relative w-full rounded-2xl border border-slate-200/80 bg-gradient-to-b from-[#f8fbff] via-white to-white overflow-hidden"
          >
            {/* Subtle Dashed Grid Rules */}
            {[25, 50, 75].map((pct) => (
              <div
                key={pct}
                className="absolute inset-x-0 border-t border-dashed border-slate-200/80 pointer-events-none"
                style={{ bottom: `${pct}%` }}
              />
            ))}

            {/* Smooth Bezier Paths */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              style={{ width: '100%', height: '220px', display: 'block' }}
              className="pointer-events-none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="gyTotalGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1467e8" stopOpacity="0.22" />
                  <stop offset="85%" stopColor="#1467e8" stopOpacity="0.01" />
                </linearGradient>
                <linearGradient id="gyPaidGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.16" />
                  <stop offset="85%" stopColor="#10b981" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {showSeries.total && (
                <>
                  <path d={totalArea} fill="url(#gyTotalGrad)" />
                  <path
                    d={totalLine}
                    fill="none"
                    stroke="#1467e8"
                    strokeWidth="2.5"
                    vectorEffect="non-scaling-stroke"
                    strokeLinecap="round"
                  />
                </>
              )}

              {showSeries.paid && (
                <>
                  <path d={paidArea} fill="url(#gyPaidGrad)" />
                  <path
                    d={paidLine}
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="2.5"
                    vectorEffect="non-scaling-stroke"
                    strokeLinecap="round"
                  />
                </>
              )}

              {showSeries.outstanding && (
                <path
                  d={outLine}
                  fill="none"
                  stroke="#FF7A00"
                  strokeWidth="2"
                  strokeDasharray="5 4"
                  vectorEffect="non-scaling-stroke"
                  strokeLinecap="round"
                />
              )}
            </svg>

            {/* Interactive Vertical Band & Crisp Circular Nodes */}
            {series.map((row, idx) => {
              const colX = getX(idx);
              const totalYBottom = 100 - getY(row.totalInr);
              const paidYBottom = 100 - getY(row.paidInr);
              const outYBottom = 100 - getY(row.outstandingInr);
              const isSelected = idx === clampedIdx;

              return (
                <button
                  key={row.label}
                  type="button"
                  aria-label={`Select ${row.label}`}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => setActiveIdx(idx)}
                  style={{ left: `${colX}%` }}
                  className="absolute inset-y-0 -translate-x-1/2 w-14 flex items-center justify-center cursor-pointer"
                >
                  {isSelected && (
                    <span className="absolute inset-y-2 w-px bg-blue-300 pointer-events-none" />
                  )}

                  {showSeries.total && (
                    <span
                      className={`absolute rounded-full border-2 border-white transition-all ${
                        isSelected
                          ? 'w-3.5 h-3.5 bg-[#1467e8] ring-4 ring-blue-500/20'
                          : 'w-2.5 h-2.5 bg-[#1467e8]'
                      }`}
                      style={{ bottom: `calc(${totalYBottom}% - 6px)` }}
                    />
                  )}

                  {showSeries.paid && (
                    <span
                      className={`absolute rounded-full border-2 border-white transition-all ${
                        isSelected
                          ? 'w-3.5 h-3.5 bg-emerald-500 ring-4 ring-emerald-500/20'
                          : 'w-2.5 h-2.5 bg-emerald-500'
                      }`}
                      style={{ bottom: `calc(${paidYBottom}% - 6px)` }}
                    />
                  )}

                  {showSeries.outstanding && (
                    <span
                      className={`absolute rounded-full border-2 border-white transition-all ${
                        isSelected ? 'w-3 h-3 bg-[#FF7A00]' : 'w-2 h-2 bg-[#FF7A00]'
                      }`}
                      style={{ bottom: `calc(${outYBottom}% - 5px)` }}
                    />
                  )}
                </button>
              );
            })}

            {/* Smart Floating Hover Tooltip Card (clamped inside canvas bounds) */}
            {activePoint && (
              <div
                style={{
                  left: tooltipAlignRight ? undefined : `calc(${xPercent}% + 14px)`,
                  right: tooltipAlignRight ? `calc(${100 - xPercent}% + 14px)` : undefined,
                }}
                className="pointer-events-none absolute top-3 w-48 rounded-xl bg-white/95 border border-slate-200/90 p-3 shadow-lg backdrop-blur-sm text-xs space-y-1.5"
              >
                <div className="font-bold text-[#102c4a] border-b border-slate-100 pb-1">
                  {activePoint.label}
                </div>
                {showSeries.total && (
                  <div className="flex items-center justify-between text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#1467e8]" />
                      Total
                    </span>
                    <strong className="gy-ui-num text-[#102c4a]">
                      ₹{activePoint.totalInr.toLocaleString('en-IN')}
                    </strong>
                  </div>
                )}
                {showSeries.paid && (
                  <div className="flex items-center justify-between text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      Paid
                    </span>
                    <strong className="gy-ui-num text-emerald-700">
                      ₹{activePoint.paidInr.toLocaleString('en-IN')}
                    </strong>
                  </div>
                )}
                {showSeries.outstanding && (
                  <div className="flex items-center justify-between text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#FF7A00]" />
                      Pending
                    </span>
                    <strong className="gy-ui-num text-[#EA580C]">
                      ₹{activePoint.outstandingInr.toLocaleString('en-IN')}
                    </strong>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* X-Axis Labels */}
          <div className="relative h-6 mt-2">
            {series.map((row, idx) => (
              <button
                key={row.label}
                type="button"
                onClick={() => setActiveIdx(idx)}
                style={{ left: `${getX(idx)}%` }}
                className={`absolute -translate-x-1/2 text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                  idx === clampedIdx ? 'text-[#1467e8]' : 'text-slate-500'
                }`}
              >
                {row.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
