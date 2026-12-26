'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import maplibregl from 'maplibre-gl';
import { BrandLogo } from '@/components/BrandLogo';
import { API_BASE } from '@/lib/session';
import { DEFAULT_ICONS, resolveIcon } from '@shared/icons';

interface SharedTrackerData {
  registrationNumber: string;
  vehicleLabel: string;
  iconId?: string;
  expiresAt: string;
  live: {
    lat: number;
    lng: number;
    speedKmh: number;
    heading: number;
    status: string;
    lastSeenAt: string;
  } | null;
}

export default function PublicShareTrackPage() {
  const params = useParams<{ token: string }>();
  const token = params?.token || '';
  const [data, setData] = useState<SharedTrackerData | null>(null);
  const [error, setError] = useState('');
  const mapEl = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);

  useEffect(() => {
    if (!token) return;
    let active = true;
    const poll = async () => {
      try {
        const res = await fetch(`${API_BASE}/v1/share/${encodeURIComponent(token)}`);
        const json = await res.json();
        if (!res.ok) {
          if (active) setError(json.error || 'Tracking link expired or unavailable.');
          return;
        }
        if (active) {
          setError('');
          setData(json as SharedTrackerData);
        }
      } catch {
        if (active) setError('Unable to reach live tracking service.');
      }
    };
    poll();
    const timer = setInterval(poll, 5000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [token]);

  useEffect(() => {
    if (!mapEl.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: mapEl.current,
      style: 'https://tiles.openfreemap.org/styles/liberty',
      center: [78.0081, 27.1767],
      zoom: 13,
      attributionControl: false,
    });
    mapRef.current = map;
    return () => {
      markerRef.current?.remove();
      markerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !data?.live) return;
    const { lat, lng, heading } = data.live;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

    const icon = resolveIcon(DEFAULT_ICONS, data.iconId);
    if (!markerRef.current) {
      const el = document.createElement('div');
      el.innerHTML = `<img src="${icon.imageUrl || '/images/icons/truck.png'}" width="32" height="32" style="width:32px;height:32px;object-fit:contain;transform:rotate(${Math.round(heading || 0)}deg);transition:transform 0.5s ease;" alt="" />`;
      markerRef.current = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([lng, lat])
        .addTo(map);
      map.easeTo({ center: [lng, lat], zoom: 15 });
    } else {
      markerRef.current.setLngLat([lng, lat]);
      const img = markerRef.current.getElement().querySelector('img');
      if (img) img.style.transform = `rotate(${Math.round(heading || 0)}deg)`;
      map.easeTo({ center: [lng, lat], duration: 700 });
    }
  }, [data]);

  return (
    <main className="min-h-screen bg-[#06142f] text-slate-100 p-4 sm:p-8 flex flex-col gap-5">
      <div className="max-w-5xl w-full mx-auto flex flex-wrap items-center justify-between gap-4">
        <BrandLogo dark size="lg" />
        {data && (
          <div className="text-xs text-slate-300 text-end">
            <div className="font-bold text-white text-sm">{data.registrationNumber}</div>
            <div>{data.vehicleLabel}</div>
          </div>
        )}
      </div>

      <div className="max-w-5xl w-full mx-auto flex-1 flex flex-col gap-3">
        {error ? (
          <div className="rounded-2xl bg-slate-900/80 border border-slate-700 p-6 text-sm text-rose-300">
            {error}
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-900/70 border border-slate-700/80 px-4 py-3 text-xs">
              <span>
                Status: <strong className="text-emerald-400 uppercase">{data?.live?.status || 'Waiting'}</strong>
              </span>
              <span>
                Speed: <strong>{data?.live ? `${data.live.speedKmh} km/h` : '—'}</strong>
              </span>
              <span>
                Updated:{' '}
                <strong>
                  {data?.live?.lastSeenAt ? new Date(data.live.lastSeenAt).toLocaleTimeString() : '—'}
                </strong>
              </span>
              <span>
                Link expires:{' '}
                <strong>{data?.expiresAt ? new Date(data.expiresAt).toLocaleString() : '—'}</strong>
              </span>
            </div>
            <div
              ref={mapEl}
              className="w-full flex-1 min-h-[420px] rounded-2xl overflow-hidden border border-slate-700"
            />
          </>
        )}
      </div>
    </main>
  );
}
