'use client';

import React, { useState } from 'react';
import { MapPin, Shield, Plus, Trash2, X } from 'lucide-react';
import type { GeofenceZone, LandmarkPin } from '@shared/types';
import { API_BASE, apiFetch } from '@/lib/session';
import { getResolvedIcon, useIconLibrary } from '@/lib/iconLibrary';
import { ManagedIconGlyph } from '@/components/IconManagerSection';

interface MapOverlaysDrawerProps {
  open: boolean;
  onClose: () => void;
  landmarks: LandmarkPin[];
  geofences: GeofenceZone[];
  defaultCenter: { lat: number; lng: number };
  onChanged: () => Promise<void>;
  onFocusCoords: (lat: number, lng: number) => void;
}

export function MapOverlaysDrawer({
  open,
  onClose,
  landmarks,
  geofences,
  defaultCenter,
  onChanged,
  onFocusCoords,
}: MapOverlaysDrawerProps) {
  const { icons } = useIconLibrary(open);
  const [tab, setTab] = useState<'landmarks' | 'geofences'>('landmarks');
  const [name, setName] = useState('');
  const [lat, setLat] = useState(defaultCenter.lat.toFixed(5));
  const [lng, setLng] = useState(defaultCenter.lng.toFixed(5));
  const [radiusM, setRadiusM] = useState('500');
  const [iconId, setIconId] = useState('warehouse');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  if (!open) return null;

  const landmarkIcons = icons.filter((i) => i.category === 'landmark');
  const geofenceIcons = icons.filter((i) => i.category === 'geofence');
  const choices = tab === 'landmarks' ? landmarkIcons : geofenceIcons;

  const switchTab = (next: 'landmarks' | 'geofences') => {
    setTab(next);
    setErr('');
    setIconId(next === 'landmarks' ? landmarkIcons[0]?.id || 'warehouse' : geofenceIcons[0]?.id || 'zone');
  };

  const handleUseCenter = () => {
    setLat(defaultCenter.lat.toFixed(5));
    setLng(defaultCenter.lng.toFixed(5));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      const endpoint = tab === 'landmarks' ? '/v1/landmarks' : '/v1/geofences';
      const payload =
        tab === 'landmarks'
          ? { name, iconId, lat: Number(lat), lng: Number(lng) }
          : { name, iconId, lat: Number(lat), lng: Number(lng), radiusM: Number(radiusM) };
      const res = await apiFetch(API_BASE + endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || 'Could not save.');
        return;
      }
      setName('');
      await onChanged();
      onFocusCoords(Number(lat), Number(lng));
    } catch {
      setErr('Cannot reach backend server.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (kind: 'landmarks' | 'geofences', id: string) => {
    try {
      const res = await apiFetch(`${API_BASE}/v1/${kind}/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (res.ok) await onChanged();
    } catch {}
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-surface border border-line rounded-2xl w-full max-w-2xl p-6 space-y-4 shadow-xl max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => switchTab('landmarks')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                tab === 'landmarks' ? 'bg-primary text-on-primary' : 'bg-muted text-subtle hover:text-ink'
              }`}
            >
              <MapPin size={14} /> Landmarks ({landmarks.length})
            </button>
            <button
              type="button"
              onClick={() => switchTab('geofences')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                tab === 'geofences' ? 'bg-primary text-on-primary' : 'bg-muted text-subtle hover:text-ink'
              }`}
            >
              <Shield size={14} /> Geofences ({geofences.length})
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-subtle hover:text-ink cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleCreate} className="bg-canvas border border-line rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-subtle">
              Add {tab === 'landmarks' ? 'Landmark Pin' : 'Geofence Zone'}
            </h3>
            <button
              type="button"
              onClick={handleUseCenter}
              className="text-xs font-semibold text-primary hover:underline cursor-pointer"
            >
              Use current map center
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={tab === 'landmarks' ? 'e.g. Agra Depot' : 'e.g. Plant Perimeter'}
              className="px-3 py-2 rounded-xl border border-line bg-surface text-xs"
            />
            <input
              type="number"
              step="0.00001"
              required
              value={lat}
              onChange={(e) => setLat(e.target.value)}
              placeholder="Latitude"
              className="px-3 py-2 rounded-xl border border-line bg-surface text-xs"
            />
            <input
              type="number"
              step="0.00001"
              required
              value={lng}
              onChange={(e) => setLng(e.target.value)}
              placeholder="Longitude"
              className="px-3 py-2 rounded-xl border border-line bg-surface text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {choices.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  title={item.name}
                  onClick={() => setIconId(item.id)}
                  className={`p-1.5 rounded-lg border cursor-pointer ${
                    iconId === item.id ? 'border-primary bg-primary/10' : 'border-line bg-surface'
                  }`}
                >
                  <ManagedIconGlyph icon={item} size={18} />
                </button>
              ))}
            </div>

            {tab === 'geofences' && (
              <label className="flex items-center gap-2 text-xs font-semibold text-ink">
                <span>Radius (m):</span>
                <input
                  type="number"
                  min={50}
                  max={50000}
                  step={50}
                  value={radiusM}
                  onChange={(e) => setRadiusM(e.target.value)}
                  className="w-24 px-2.5 py-1.5 rounded-xl border border-line bg-surface text-xs"
                />
              </label>
            )}

            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold cursor-pointer"
            >
              <Plus size={14} /> {busy ? 'Saving...' : 'Add'}
            </button>
          </div>
          {err && <p className="text-xs text-rose-600">{err}</p>}
        </form>

        <div className="overflow-y-auto divide-y divide-line border border-line rounded-xl">
          {(tab === 'landmarks' ? landmarks : geofences).length === 0 ? (
            <p className="p-4 text-xs text-subtle text-center">
              No {tab} saved yet. Add one above to display it on the map.
            </p>
          ) : tab === 'landmarks' ? (
            landmarks.map((item) => {
              const icon = getResolvedIcon(icons, item.iconId);
              return (
                <div key={item.id} className="px-4 py-2.5 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      onFocusCoords(item.lat, item.lng);
                      onClose();
                    }}
                    className="flex items-center gap-3 text-start cursor-pointer"
                  >
                    <ManagedIconGlyph icon={icon} size={22} />
                    <div>
                      <div className="text-xs font-bold text-ink">{item.name}</div>
                      <div className="text-[11px] text-subtle font-mono">
                        {item.lat.toFixed(5)}, {item.lng.toFixed(5)}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete('landmarks', item.id)}
                    className="p-1.5 rounded-lg text-subtle hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })
          ) : (
            geofences.map((zone) => {
              const icon = getResolvedIcon(icons, zone.iconId);
              return (
                <div key={zone.id} className="px-4 py-2.5 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      onFocusCoords(zone.lat, zone.lng);
                      onClose();
                    }}
                    className="flex items-center gap-3 text-start cursor-pointer"
                  >
                    <ManagedIconGlyph icon={icon} size={22} />
                    <div>
                      <div className="text-xs font-bold text-ink">{zone.name}</div>
                      <div className="text-[11px] text-subtle font-mono">
                        {zone.radiusM}m radius &middot; {zone.lat.toFixed(4)}, {zone.lng.toFixed(4)}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete('geofences', zone.id)}
                    className="p-1.5 rounded-lg text-subtle hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
