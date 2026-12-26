'use client';

import React, { useEffect, useState } from 'react';
import type maplibregl from 'maplibre-gl';
import { X, Clock, MapPin } from 'lucide-react';
import type { HistoryEvent, ManagedIcon } from '@shared/types';
import { ManagedIconGlyph } from './IconManagerSection';

interface MapAlertCalloutProps {
  map: maplibregl.Map | null;
  ready: boolean;
  alert: HistoryEvent | null;
  icon: ManagedIcon;
  open: boolean;
  formattedTime: string;
  onClose: () => void;
}

/**
 * Custom anchored map callout rendered above the clicked Alert marker.
 * Tracks MapLibre pan/zoom/resize coordinates without using default browser popups.
 */
export function MapAlertCallout({
  map,
  ready,
  alert,
  icon,
  open,
  formattedTime,
  onClose,
}: MapAlertCalloutProps) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!map || !ready || !alert || !open) {
      setPos(null);
      return;
    }

    const sync = () => {
      try {
        const pt = map.project([alert.lng, alert.lat]);
        setPos({ x: pt.x, y: pt.y });
      } catch {
        setPos(null);
      }
    };

    sync();
    map.on('move', sync);
    map.on('zoom', sync);
    map.on('resize', sync);
    return () => {
      map.off('move', sync);
      map.off('zoom', sync);
      map.off('resize', sync);
    };
  }, [map, ready, alert, open]);

  if (!alert || !open || !pos) return null;

  return (
    <div
      role="dialog"
      aria-label={alert.label}
      className="pointer-events-auto absolute z-30 w-64 -translate-x-1/2 -translate-y-full pb-3"
      style={{ left: pos.x, top: pos.y - 16 }}
    >
      <div className="relative rounded-2xl bg-surface/98 border border-primary/50 shadow-xl backdrop-blur-sm p-3 text-xs space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="size-8 rounded-lg flex items-center justify-center shrink-0 border border-line"
              style={{ backgroundColor: `${icon.color}18`, color: icon.color }}
            >
              <ManagedIconGlyph icon={icon} size={18} />
            </span>
            <div className="min-w-0">
              <div className="font-bold text-ink truncate">{alert.label}</div>
              <div className="text-[11px] font-medium text-primary truncate">{alert.details}</div>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close alert callout"
            onClick={onClose}
            className="p-1 rounded-lg text-subtle hover:text-ink cursor-pointer shrink-0"
          >
            <X size={14} />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-1 pt-1.5 border-t border-line text-[11px] text-subtle">
          <div className="flex items-center gap-1.5">
            <Clock size={12} className="text-primary shrink-0" />
            <span className="font-medium text-ink">{formattedTime}</span>
          </div>
          <div className="flex items-center gap-1.5 font-mono">
            <MapPin size={12} className="text-primary shrink-0" />
            <span>
              {alert.lat.toFixed(5)}, {alert.lng.toFixed(5)}
            </span>
          </div>
        </div>

        {/* Bottom pointer diamond */}
        <span
          aria-hidden="true"
          className="absolute left-1/2 -bottom-1.5 size-3 -translate-x-1/2 rotate-45 bg-surface border-r border-b border-primary/50"
        />
      </div>
    </div>
  );
}
