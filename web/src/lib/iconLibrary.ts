'use client';

import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_ICONS, resolveIcon } from '@shared/icons';
import type { ManagedIcon } from '@shared/types';
import { API_BASE, apiFetch } from './session';

const ICONS_EVENT = 'gy-icons-changed';

export function notifyIconsChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(ICONS_EVENT));
  }
}

export function useIconLibrary(enabled = true) {
  const [icons, setIcons] = useState<ManagedIcon[]>(DEFAULT_ICONS);
  const [loading, setLoading] = useState(enabled);

  const refresh = useCallback(async () => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    try {
      const res = await apiFetch(`${API_BASE}/v1/icons`);
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json.icons) && json.icons.length > 0) {
          setIcons(json.icons);
        }
      }
    } catch {
      // Fall back to built-in catalog when offline.
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    refresh();
    const onChange = () => {
      refresh();
    };
    window.addEventListener(ICONS_EVENT, onChange);
    return () => window.removeEventListener(ICONS_EVENT, onChange);
  }, [enabled, refresh]);

  return { icons, loading, refresh };
}

export function iconMarkup(icon: ManagedIcon, size = 26, heading = 0): string {
  const src = icon.imageUrl || '/images/icons/truck.png';
  const safeUrl = src.replace(/"/g, '&quot;');
  const rotate = Number.isFinite(heading) ? `transform:rotate(${Math.round(heading)}deg);` : '';
  return `<img src="${safeUrl}" alt="" width="${size}" height="${size}" style="width:${size}px;height:${size}px;object-fit:contain;display:block;${rotate}filter:drop-shadow(0 2px 4px rgba(15,23,42,0.45));" />`;
}

export function getResolvedIcon(icons: ManagedIcon[], iconId?: string): ManagedIcon {
  return resolveIcon(icons, iconId);
}

export function alertIconIdFor(
  eventType: 'overspeed' | 'geofence_enter' | 'geofence_exit' | 'mock_gps' | 'low_battery'
): string {
  switch (eventType) {
    case 'overspeed':
      return 'speed';
    case 'low_battery':
      return 'wrench';
    case 'geofence_enter':
    case 'geofence_exit':
      return 'gate';
    default:
      return 'sos';
  }
}

export function buildHighlightedAlertPin(
  icon: ManagedIcon,
  title: string,
  reducedMotion = false,
  highlighted = true
): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.title = title;
  btn.setAttribute('aria-label', title);
  const outerSize = highlighted ? 42 : 30;
  btn.style.cssText = `width:${outerSize}px;height:${outerSize}px;border:none;background:transparent;cursor:pointer;padding:0;z-index:${
    highlighted ? 5 : 2
  };`;

  const pulse =
    highlighted && !reducedMotion
      ? `<span style="position:absolute;inset:2px;border-radius:9999px;background:${icon.color};opacity:0.42;animation:gy-marker-pulse 1.7s ease-out infinite;pointer-events:none;"></span>`
      : '';

  const ringSize = highlighted ? 32 : 26;
  const imgSize = highlighted ? 20 : 17;
  const border = highlighted ? `2.5px solid ${icon.color}` : '1.5px solid #ffffff';

  btn.innerHTML =
    `<span style="position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center;">` +
    pulse +
    `<span style="position:relative;width:${ringSize}px;height:${ringSize}px;border-radius:9999px;background:rgba(255,255,255,0.96);border:${border};box-shadow:0 3px 10px rgba(15,23,42,0.34);display:flex;align-items:center;justify-content:center;">` +
    `<img src="${icon.imageUrl || '/images/icons/sos.png'}" width="${imgSize}" height="${imgSize}" style="width:${imgSize}px;height:${imgSize}px;object-fit:contain;" alt="" />` +
    `</span>` +
    `</span>`;
  return btn;
}
