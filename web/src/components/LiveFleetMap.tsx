'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DataTable } from './ui/DataTable';
import type { GeofenceZone, HistoryEvent, LandmarkPin, LicensedVehicle } from '@shared/types';
import type { ColumnDef, RowSelectionState } from '@tanstack/react-table';
import { TrackerAnalytics as Charts } from './TrackerAnalytics';
import { defaultLimits, healthIssues } from '@shared/health';
import { usePreferences } from './Preferences';
import Link from 'next/link';
import { apiFetch, API_BASE } from '@/lib/session';
import maplibregl from 'maplibre-gl';
import type { TelemetryPoint, VehicleLiveState } from '@shared/types';

import { useTrackerRoute } from '@/lib/useTrackerRoute';
import { useLiveVehicles } from '@/lib/useLiveVehicles';
import { previewFleet, previewHistory } from '@/lib/fleetPreview';
import {
  alertIconIdFor,
  buildHighlightedAlertPin,
  getResolvedIcon,
  useIconLibrary,
} from '@/lib/iconLibrary';
import { buildTripPackets } from '@shared/tripPackets';
import { ManagedIconGlyph } from './IconManagerSection';
import { MapOverlaysDrawer } from './MapOverlaysDrawer';
import { MapAlertCallout } from './MapAlertCallout';
import {
  RadioTower,
  FlaskConical,
  ChevronDown,
  Check,
  X,
  LocateFixed,
  Wifi,
  Navigation,
  Pause,
  Share2,
  Clock,
  MapPin,
  WifiOff,
  SlidersHorizontal,
  AlertTriangle,
  LayoutPanelLeft,
  Maximize2,
  Minimize2,
} from 'lucide-react';
const TrackerAnalytics = React.memo(Charts);
function located(v: VehicleLiveState) {
  return (
    v.onDuty &&
    Number.isFinite(v.lat) &&
    Number.isFinite(v.lng) &&
    Math.abs(v.lat) <= 90 &&
    Math.abs(v.lng) <= 180
  );
}
function expiresAt(v: VehicleLiveState) {
  return Date.parse(v.lastSeenAt) + (v.isMock ? 8000 : 60000);
}
function status(v: VehicleLiveState, time: number) {
  if (!v.onDuty) return 'Waiting';
  if (v.status === 'offline') return 'Offline';
  if (time > expiresAt(v)) return 'Stale';
  return v.status === 'moving' ? 'Moving' : 'Stopped';
}
const markerColors = {
  Moving: '#059669',
  Stopped: '#b77908',
  Stale: '#d99014',
  Waiting: '#64748b',
  Offline: '#71717a',
};
const emptyRoute: TelemetryPoint[] = [];

function TrackerFilter({
  value,
  labels,
  totals,
  change,
}: {
  value: string;
  labels: string[];
  totals: Record<string, number>;
  change: (label: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const name = (label: string) => (label === 'All' ? 'All statuses' : label);
  useEffect(() => {
    if (!open) return;
    function dismiss(e: PointerEvent) {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open]);
  return (
    <div
      ref={root}
      className="status-filter"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          setOpen(false);
          trigger.current?.focus();
        }
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          setOpen(true);
          const options = Array.from(
            root.current?.querySelectorAll<HTMLButtonElement>('[role=group] button') ?? []
          );
          if (!options.length) {
            requestAnimationFrame(() =>
              root.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus()
            );
            return;
          }
          const index = options.indexOf(document.activeElement as HTMLButtonElement);
          options[(index + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length].focus();
        }
      }}
    >
      <button
        ref={trigger}
        type="button"
        className="status-trigger"
        aria-expanded={open}
        data-state={value}
        onClick={() => setOpen(!open)}
      >
        <i />
        {name(value)}
        <b>{totals[value] ?? 0}</b>
        <ChevronDown size={14} />
      </button>
      {open && (
        <div role="group" aria-label="Tracker status">
          {labels.map((label) => (
            <button
              key={label}
              type="button"
              data-state={label}
              aria-pressed={value === label}
              onClick={() => {
                if (value !== label) change(label);
                setOpen(false);
                trigger.current?.focus();
              }}
            >
              <i />
              {name(label)}
              <b>{totals[label] ?? 0}</b>
              {value === label && <Check size={15} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
export default function LiveFleetMap({
  registry,
  liveOnly = false,
  canReadHistory = true,
  speedUnit = 'kmh',
  publicPreview = false,
  onOpenHistory,
}: {
  registry: LicensedVehicle[];
  liveOnly?: boolean;
  canReadHistory?: boolean;
  speedUnit?: 'kmh' | 'mph';
  publicPreview?: boolean;
  onOpenHistory?: (vehicleId: string) => void;
}) {
  const { prefs, update } = usePreferences();
  const [customize, setCustomize] = useState(false);
  const [attention, setAttention] = useState(false);
  const [focusMap, setFocusMap] = useState(false);
  useEffect(() => {
    if (!focusMap) return;
    const exit = (e: KeyboardEvent) => { if (e.key === 'Escape') setFocusMap(false) };
    window.addEventListener('keydown',exit);
    return () => window.removeEventListener('keydown',exit);
  },[focusMap]);
  const [showRoute, setShowRoute] = useState(false);
  const [showAlertsOnMap, setShowAlertsOnMap] = useState(true);
  const [showLandmarksOnMap, setShowLandmarksOnMap] = useState(true);
  const [mapMenuOpen, setMapMenuOpen] = useState(false);
  const [mapStyleMode, setMapStyleMode] = useState<'muted' | 'osm' | 'voyager' | 'dark'>('osm');
  useEffect(() => {
    setShowLandmarksOnMap(prefs.mapShowLandmarks);
  }, [prefs.mapShowLandmarks]);
  const formatSpeed = (kmh: number) =>
    speedUnit === 'mph' ? Math.round(kmh / 1.609344) + ' mph' : kmh + ' km/h';
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const monitorToolsRef = useRef<HTMLDivElement | null>(null);
  const centeredId = useRef<string | undefined>(undefined);
  const iconMarkersRef = useRef<Map<string, maplibregl.Marker>>(new Map());
  const overlayMarkersRef = useRef<maplibregl.Marker[]>([]);
  const alertMarkersRef = useRef<maplibregl.Marker[]>([]);
  const markerAnimRef = useRef<
    Map<string, { lng: number; lat: number; heading: number; raf?: number }>
  >(new Map());
  useEffect(() => {
    if (!customize) return;
    const onPointerDown = (event: MouseEvent) => {
      if (monitorToolsRef.current && !monitorToolsRef.current.contains(event.target as Node)) {
        setCustomize(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setCustomize(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [customize]);

  const { icons: iconCatalog } = useIconLibrary(!publicPreview);
  const [landmarks, setLandmarks] = useState<LandmarkPin[]>([]);
  const [geofences, setGeofences] = useState<GeofenceZone[]>([]);
  const [overlaysOpen, setOverlaysOpen] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [homeAlertSelection, setHomeAlertSelection] = useState<RowSelectionState>({});
  const [selectedHomeAlertId, setSelectedHomeAlertId] = useState<string | null>(null);
  const [homeCalloutOpen, setHomeCalloutOpen] = useState(false);

  const loadOverlays = useCallback(async () => {
    if (publicPreview) return;
    try {
      const [lmRes, gfRes] = await Promise.all([
        apiFetch(`${API_BASE}/v1/landmarks`),
        apiFetch(`${API_BASE}/v1/geofences`),
      ]);
      if (lmRes.ok) {
        const j = await lmRes.json();
        setLandmarks(j.landmarks || []);
      }
      if (gfRes.ok) {
        const j = await gfRes.json();
        setGeofences(j.geofences || []);
      }
    } catch {}
  }, [publicPreview]);

  useEffect(() => {
    if (!publicPreview) loadOverlays();
  }, [loadOverlays, publicPreview]);
  const vehicleIconById = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of registry) {
      if (r.iconId) map.set(r.vehicleId, r.iconId);
    }
    return map;
  }, [registry]);

  const [mode, setMode] = useState(publicPreview ? 'preview' : 'live');
  const [sample, setSample] = useState<VehicleLiveState | null>(null);
  const preview = mode === 'preview';
  const phone = !liveOnly && !publicPreview && mode === 'phone';
  useEffect(() => {
    const readMode = () => {
      if (publicPreview) {
        setAttention(false);
        setMode('preview');
        setSelectedVehicleId((prev) => prev || 'preview-0');
        setFollow(true);
        return;
      }
      const hash = window.location.hash;
      setAttention(false);
      setMode(hash === '#phone' ? 'phone' : hash === '#preview' ? 'preview' : 'live');
      setQuery('');
      setFilter('All');
      setSelectedVehicleId(
        hash === '#preview'
          ? 'preview-0'
          : hash === '#live' || hash === '#home' || !hash
          ? new URLSearchParams(location.search).get('vehicle')
          : null
      );
      setFollow(true);
    };
    readMode();
    window.addEventListener('hashchange', readMode);
    return () => window.removeEventListener('hashchange', readMode);
  }, [liveOnly, publicPreview]);
  const demo = phone || preview;
  const { live, connection } = useLiveVehicles(!demo);
  const switchDemo = () => {
    const next = preview ? 'live' : 'preview';
    setAttention(false);
    setMode(next);
    setSelectedVehicleId(preview ? null : 'preview-0');
    setFilter('All');
    setQuery('');
    setFollow(true);
    if (location.hash === '#preview') location.hash = 'home';
  };
  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    if (!phone) return;
    async function poll() {
      try {
        const response = await apiFetch(API_BASE + '/v1/simulation', { signal: controller.signal });
        const data = response.ok ? await response.json() : null;
        if (!controller.signal.aborted) setSample(data?.vehicle ?? null);
      } catch {
        if (!controller.signal.aborted) setSample(null);
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(poll, 1000);
      }
    }
    void poll();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [phone, liveOnly]);
  const [now, setNow] = useState(Date.now);
  const sampleTime = Math.floor(now / 5000) * 5000;
  const samples = useMemo(() => (preview ? previewFleet(sampleTime) : []), [preview, sampleTime]);
  const vehicles = useMemo(
    () => (phone ? (sample ? [sample] : []) : preview ? samples : live),
    [phone, sample, preview, samples, live]
  );
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);


  const [mapUnavailable, setMapUnavailable] = useState(false);
  const [tiles, setTiles] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [follow, setFollow] = useState(true);
  useEffect(() => {
    if (!selectedVehicleId && vehicles.length) {
      const firstLocated = vehicles.find((v) => located(v)) ?? vehicles[0];
      if (firstLocated) setSelectedVehicleId(firstLocated.vehicleId);
    }
  }, [selectedVehicleId, vehicles]);
  useEffect(() => {
    setFollow(true);
    setFilter('All');
    setQuery('');

    centeredId.current = undefined;
  }, [phone]);

  const [ready, setReady] = useState(false);

  const names = useMemo(() => new Map(registry.map((v) => [v.vehicleId, v.fleetName])), [registry]);
  const [expiryRevision, setExpiryRevision] = useState(0);
  // Recompute freshness only on telemetry changes or when the next fix becomes stale.
  const { states, totals, nextExpiry } = useMemo(() => {
    const time = Date.now();
    const states = new Map<string, ReturnType<typeof status>>();
    const totals: Record<string, number> = { All: vehicles.length, Online: 0 };
    let nextExpiry = Infinity;
    for (const v of vehicles) {
      const label = status(v, time);
      states.set(v.vehicleId, label);
      totals[label] = (totals[label] ?? 0) + 1;
      if (label === 'Moving' || label === 'Stopped') {
        totals.Online++;
        nextExpiry = Math.min(nextExpiry, expiresAt(v));
      }
    }
    return { states, totals, nextExpiry };
  }, [vehicles, expiryRevision]);
  useEffect(() => {
    if (!Number.isFinite(nextExpiry)) return;
    const timer = setTimeout(
      () => setExpiryRevision((n) => n + 1),
      Math.min(2147483647, Math.max(1, nextExpiry - Date.now() + 1))
    );
    return () => clearTimeout(timer);
  }, [nextExpiry, expiryRevision]);
  const state = (v: VehicleLiveState) => states.get(v.vehicleId)!;
  const online = (v: VehicleLiveState) => state(v) === 'Moving' || state(v) === 'Stopped';
  const term = query.toLowerCase().trim();
  const issues = useMemo(() => {
    const result = new Map<string,string[]>();
    for (const v of vehicles) {
      const flags = healthIssues(v, states.get(v.vehicleId)!, prefs.limits);
      if (flags.length) result.set(v.vehicleId,flags);
    }
    return result;
  }, [vehicles, states, prefs.limits]);
  const visible = useMemo(
    () =>
      vehicles.filter(
        (v) =>
          (!attention || issues.has(v.vehicleId)) &&
          (filter === 'All' || (filter === 'Online' ? online(v) : state(v) === filter)) &&
          (!term ||
            [
              v.registrationNumber,
              v.vehicleLabel,
              v.vehicleId,
              v.driverName,
              preview ? 'Demo' : names.get(v.vehicleId),
            ]
              .join(' ')
              .toLowerCase()
              .includes(term))
      ),
    [vehicles, states, filter, term, names, attention, issues]
  );
  const selectedVehicle = visible.find((v) => v.vehicleId === selectedVehicleId);
  const activeId = selectedVehicle?.vehicleId;
  const route = useTrackerRoute(canReadHistory && !demo ? activeId : undefined, true);
  const simulated = useMemo(
    () => (preview && activeId ? previewHistory(activeId, sampleTime) : emptyRoute),
    [preview, activeId, sampleTime]
  );
  const routePoints = preview
    ? simulated
    : route && route.id === activeId && !demo && canReadHistory
    ? route.points
    : emptyRoute;
  const historyNotice = !activeId
    ? 'Choose a tracker to see its history.'
    : preview
    ? ''
    : phone
    ? 'No saved history in phone simulation.'
    : !canReadHistory
    ? 'Route history is unavailable for this account.'
    : route?.id !== activeId
    ? 'Loading GPS history…'
    : route.error
    ? 'Could not load GPS history.'
    : !routePoints.length
    ? 'No recorded GPS fixes yet.'
    : '';


  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  // OpenStreetMap raster basemap
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    if (!mapContainerRef.current.ownerDocument.createElement('canvas').getContext('webgl2')) {
      setMapUnavailable(true);
      return;
    }
    const map = new maplibregl.Map({
      cancelPendingTileRequestsWhileZooming: true,
      container: mapContainerRef.current,
      style: {
        version: 8,
        sources: {
          osm: {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
          },
        },
        layers: [
          {
            id: 'osm-tiles',
            type: 'raster',
            source: 'osm',
            paint: { 'raster-saturation': 0, 'raster-contrast': 0 },
          },
        ],
      },
      center: [77.85, 27.32],
      zoom: 9,
    });

    map.on('error', (event) => {
      if (('sourceId' in event && event.sourceId === 'osm') || 'tile' in event) {
        setTiles(false);
      } else {
        console.warn('Map rendering issue', event.error.message);
      }
    });
    map.on('sourcedata', (event) => {
      if (event.sourceId === 'osm' && event.tile && event.tile.state === 'loaded') setTiles(true);
    });
    map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left');
    const resize = new ResizeObserver(() => map.resize());
    resize.observe(mapContainerRef.current);
    map.once('style.load', () => {
      map.addSource('geofences', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addLayer({
        id: 'geofence-fill',
        type: 'fill',
        source: 'geofences',
        paint: { 'fill-color': '#7047ff', 'fill-opacity': 0.14 },
      });
      map.addLayer({
        id: 'geofence-stroke',
        type: 'line',
        source: 'geofences',
        paint: { 'line-color': '#7047ff', 'line-width': 2, 'line-dasharray': [2, 2] },
      });
      map.addSource('active-route', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates: [] },
        },
      });
      map.addLayer({
        id: 'active-route-line',
        type: 'line',
        source: 'active-route',
        paint: {
          'line-color': '#7047ff',
          'line-width': 4,
          'line-opacity': 0.9,
        },
      });

      map.addSource('trackers', {
        type: 'geojson',
        cluster: true,
        clusterRadius: 38,
        clusterMaxZoom: 14,
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addLayer({
        id: 'dots',
        type: 'circle',
        source: 'trackers',
        paint: {
          'circle-radius': ['case', ['has', 'point_count'], 16, 8],
          'circle-color': ['coalesce', ['get', 'color'], '#24232a'],
          'circle-stroke-color': 'white',
          'circle-stroke-width': 2,
          'circle-opacity': ['coalesce', ['get', 'opacity'], 1],
        },
      });
      map.addSource('focus', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'focused',
        type: 'circle',
        source: 'focus',
        paint: {
          'circle-radius': 11,
          'circle-color': ['get', 'color'],
          'circle-stroke-width': 5,
          'circle-stroke-color': '#ffffff',
        },
      });
      // Keep cluster counts readable without a remote font service.
      const badges = new Map<number, maplibregl.Marker>();
      function syncClusters() {
        if (!map.getLayer('dots')) return;
        const ids = new Set<number>();
        for (const f of map.queryRenderedFeatures({ layers: ['dots'] })) {
          if (!f.properties.cluster || f.geometry.type !== 'Point') continue;
          const id = Number(f.properties.cluster_id);
          ids.add(id);
          let marker = badges.get(id);
          if (!marker) {
            const el = document.createElement('span');
            el.className = 'cluster-label';
            marker = new maplibregl.Marker({ element: el })
              .setLngLat(f.geometry.coordinates as [number, number])
              .addTo(map);
            badges.set(id, marker);
          }
          const value = String(f.properties.point_count_abbreviated);
          if (marker.getElement().textContent !== value) marker.getElement().textContent = value;
          const [lng, lat] = f.geometry.coordinates;
          if (marker.getLngLat().lng !== lng || marker.getLngLat().lat !== lat)
            marker.setLngLat([lng, lat]);
        }
        for (const [id, marker] of badges)
          if (!ids.has(id)) {
            marker.remove();
            badges.delete(id);
          }
      }
      map.on('moveend', syncClusters);
      map.on('sourcedata', (e) => {
        if (e.sourceId === 'trackers' && e.isSourceLoaded) map.once('render', syncClusters);
      });
      map.on('click', 'dots', async (e) => {
        const feature = e.features?.[0];
        if (!feature || feature.geometry.type !== 'Point') return;
        const props = feature.properties;
        if (props.cluster) {
          const zoom = await map
            .getSource<maplibregl.GeoJSONSource>('trackers')
            ?.getClusterExpansionZoom(props.cluster_id);
          if (mapRef.current === map) {
            setFollow(false);
            map.easeTo({ center: feature.geometry.coordinates as [number, number], zoom });
          }
        } else {
          setSelectedVehicleId(props.id);
          setFollow(true);
        }
      });
      map.on('mouseenter', 'dots', () => (map.getCanvas().style.cursor = 'pointer'));
      map.on('mouseleave', 'dots', () => (map.getCanvas().style.cursor = ''));
      setReady(true);
      if (['#live', '#phone', '#preview'].includes(location.hash))
        document.getElementById('tracker-map')?.scrollIntoView();
    });
    map.addControl(new maplibregl.FullscreenControl(), 'top-right');
    map.addControl(new maplibregl.NavigationControl(), 'top-right');
    map.on('dragstart', () => setFollow(false));
    mapRef.current = map;

    return () => {
      resize.disconnect();
      centeredId.current = undefined;
      map.remove();
      mapRef.current = null;
    };
  }, []);

  const fixes = useMemo(
    () => visible.filter(v => (preview || v.vehicleId === activeId) && located(v)),
    [visible, activeId, preview]
  );
  function fit(points: { lng: number; lat: number }[]) {
    const bounds = new maplibregl.LngLatBounds();
    points.forEach((p) => bounds.extend([p.lng, p.lat]));
    if (!bounds.isEmpty())
      mapRef.current?.fitBounds(bounds, { padding: 55, maxZoom: 15, animate: !prefs.reduce });
  }
  useEffect(() => {
    if (!ready) return;

    const map = mapRef.current;
    map?.getSource<maplibregl.GeoJSONSource>('trackers')?.setData({
      type: 'FeatureCollection',
      features: [],
    });

    if (!map) return;

    const seen = new Set<string>();
    const setFocusPoint = (id: string, color: string, lng: number, lat: number) => {
      map.getSource<maplibregl.GeoJSONSource>('focus')?.setData({
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [lng, lat] },
            properties: { id, color, opacity: 1 },
          },
        ],
      });
    };

    if (!fixes.length) {
      map.getSource<maplibregl.GeoJSONSource>('focus')?.setData({
        type: 'FeatureCollection',
        features: [],
      });
    }

    for (const v of fixes) {
      seen.add(v.vehicleId);
      const s = state(v);
      const ringColor = markerColors[s];
      const resolved = getResolvedIcon(iconCatalog, vehicleIconById.get(v.vehicleId));
      const isSelected = activeId === v.vehicleId;
      const rawHeading = v.hasHeading !== false && Number.isFinite(v.heading) ? v.heading : 0;

      let marker = iconMarkersRef.current.get(v.vehicleId);
      let anim = markerAnimRef.current.get(v.vehicleId);

      if (!marker) {
        const el = document.createElement('button');
        el.type = 'button';
        el.title = `${v.registrationNumber} · ${resolved.name}`;
        el.setAttribute('aria-label', v.registrationNumber);
        el.style.cssText =
          'width:40px;height:40px;background:transparent;border:none;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;';

        const body = document.createElement('div');
        body.className = 'gy-marker-body';
        body.style.cssText =
          'position:relative;width:34px;height:34px;display:flex;align-items:center;justify-content:center;transition:transform 0.22s cubic-bezier(0.22,1,0.36,1);';

        const pulse = document.createElement('span');
        pulse.className = 'gy-marker-pulse';
        pulse.style.cssText =
          'position:absolute;inset:-3px;border-radius:9999px;pointer-events:none;opacity:0;';

        const img = document.createElement('img');
        img.className = 'gy-marker-img';
        img.width = 28;
        img.height = 28;
        img.alt = '';
        img.style.cssText =
          'width:28px;height:28px;object-fit:contain;display:block;transition:transform 0.6s cubic-bezier(0.22,1,0.36,1);filter:drop-shadow(0 2px 4px rgba(15,23,42,0.45));';

        const dot = document.createElement('span');
        dot.className = 'gy-marker-dot';
        dot.style.cssText =
          'position:absolute;right:0;bottom:0;width:9px;height:9px;border-radius:9999px;border:1.5px solid #fff;transition:background-color 0.25s ease;';

        body.append(pulse, img, dot);
        el.appendChild(body);
        el.addEventListener('click', (ev) => {
          ev.stopPropagation();
          setSelectedVehicleId(v.vehicleId);
          setFollow(true);
        });
        marker = new maplibregl.Marker({ element: el, anchor: 'center' })
          .setLngLat([v.lng, v.lat])
          .addTo(map);
        iconMarkersRef.current.set(v.vehicleId, marker);
        anim = { lng: v.lng, lat: v.lat, heading: rawHeading };
        markerAnimRef.current.set(v.vehicleId, anim);
        setFocusPoint(v.vehicleId, ringColor, v.lng, v.lat);
      }

      const el = marker.getElement();
      el.style.zIndex = isSelected ? '3' : '1';
      el.title = `${v.registrationNumber} · ${resolved.name}`;

      const body = el.querySelector<HTMLDivElement>('.gy-marker-body');
      const pulse = el.querySelector<HTMLSpanElement>('.gy-marker-pulse');
      const img = el.querySelector<HTMLImageElement>('.gy-marker-img');
      const dot = el.querySelector<HTMLSpanElement>('.gy-marker-dot');

      if (body) body.style.transform = `scale(${isSelected ? 1.18 : 1})`;
      if (dot) dot.style.backgroundColor = ringColor;
      if (pulse) {
        if (s === 'Moving' && !prefs.reduce) {
          pulse.style.backgroundColor = ringColor;
          pulse.style.animation = 'gy-marker-pulse 1.8s ease-out infinite';
          pulse.style.opacity = '0.5';
        } else {
          pulse.style.animation = 'none';
          pulse.style.opacity = '0';
        }
      }

      // Shortest-angle heading rotation so wrapping 355° -> 5° turns smoothly
      const prevHeading = anim?.heading ?? rawHeading;
      const deltaHeading = ((rawHeading - prevHeading + 540) % 360) - 180;
      const smoothHeading = prevHeading + deltaHeading;
      if (anim) anim.heading = smoothHeading;

      if (img) {
        const targetSrc = resolved.imageUrl || '/images/icons/truck.png';
        if (img.getAttribute('src') !== targetSrc) img.src = targetSrc;
        img.style.transform = `rotate(${Math.round(smoothHeading)}deg)`;
      }

      // Smoothly interpolate marker + focus ring between coordinates
      const startLng = anim?.lng ?? v.lng;
      const startLat = anim?.lat ?? v.lat;
      const endLng = v.lng;
      const endLat = v.lat;

      if (anim?.raf) cancelAnimationFrame(anim.raf);

      if (prefs.reduce || (Math.abs(startLng - endLng) < 1e-7 && Math.abs(startLat - endLat) < 1e-7)) {
        if (anim) {
          anim.lng = endLng;
          anim.lat = endLat;
        }
        marker.setLngLat([endLng, endLat]);
        setFocusPoint(v.vehicleId, ringColor, endLng, endLat);
      } else if (anim) {
        const duration = 850;
        const startTime = performance.now();
        const currentMarker = marker;
        const step = (now: number) => {
          const rawT = Math.min(1, (now - startTime) / duration);
          const eased = 1 - Math.pow(1 - rawT, 3);
          const curLng = startLng + (endLng - startLng) * eased;
          const curLat = startLat + (endLat - startLat) * eased;
          anim.lng = curLng;
          anim.lat = curLat;
          currentMarker.setLngLat([curLng, curLat]);
          setFocusPoint(v.vehicleId, ringColor, curLng, curLat);
          if (rawT < 1) {
            anim.raf = requestAnimationFrame(step);
          } else {
            anim.raf = undefined;
          }
        };
        anim.raf = requestAnimationFrame(step);
      }
    }

    for (const [id, marker] of iconMarkersRef.current) {
      if (!seen.has(id)) {
        const anim = markerAnimRef.current.get(id);
        if (anim?.raf) cancelAnimationFrame(anim.raf);
        markerAnimRef.current.delete(id);
        marker.remove();
        iconMarkersRef.current.delete(id);
      }
    }
  }, [fixes, activeId, ready, states, iconCatalog, vehicleIconById, prefs.reduce]);

  // Render saved Landmarks & Geofences when enabled
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;

    for (const m of overlayMarkersRef.current) m.remove();
    overlayMarkersRef.current = [];

    const gfSource = map.getSource<maplibregl.GeoJSONSource>('geofences');
    if (!showLandmarksOnMap) {
      gfSource?.setData({ type: 'FeatureCollection', features: [] });
      return;
    }

    // Build circle polygons for geofences
    const circleFeatures = geofences.map((zone) => {
      const steps = 40;
      const latRad = (zone.lat * Math.PI) / 180;
      const dLat = zone.radiusM / 111320;
      const dLng = zone.radiusM / (111320 * Math.max(0.2, Math.cos(latRad)));
      const ring: [number, number][] = [];
      for (let i = 0; i <= steps; i++) {
        const theta = (i / steps) * 2 * Math.PI;
        ring.push([zone.lng + dLng * Math.cos(theta), zone.lat + dLat * Math.sin(theta)]);
      }
      return {
        type: 'Feature' as const,
        properties: { name: zone.name },
        geometry: { type: 'Polygon' as const, coordinates: [ring] },
      };
    });
    gfSource?.setData({ type: 'FeatureCollection', features: circleFeatures });

    const addStaticPin = (title: string, lat: number, lng: number, iconId: string) => {
      const resolved = getResolvedIcon(iconCatalog, iconId);
      const el = document.createElement('div');
      el.title = title;
      el.style.cssText = 'width:26px;height:26px;pointer-events:auto;cursor:pointer;';
      const img = document.createElement('img');
      img.src = resolved.imageUrl || '/images/icons/warehouse.png';
      img.width = 26;
      img.height = 26;
      img.alt = title;
      img.style.cssText =
        'width:26px;height:26px;object-fit:contain;filter:drop-shadow(0 2px 4px rgba(15,23,42,0.4));';
      el.appendChild(img);
      const mk = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([lng, lat])
        .addTo(map);
      overlayMarkersRef.current.push(mk);
    };

    for (const lm of landmarks) {
      addStaticPin(`${lm.name} (Landmark)`, lm.lat, lm.lng, lm.iconId);
    }
    for (const gf of geofences) {
      addStaticPin(`${gf.name} (${gf.radiusM}m zone)`, gf.lat, gf.lng, gf.iconId);
    }
  }, [ready, landmarks, geofences, iconCatalog, showLandmarksOnMap]);

  // Render ONLY the selected Alert on Home map, highlighted; click icon -> open custom callout
  const todayAlerts = useMemo(() => {
    if (!activeId || !routePoints.length) return [];
    return buildTripPackets(routePoints, landmarks, geofences, { overspeedKmh: 80 }).events;
  }, [activeId, routePoints, landmarks, geofences]);

  const selectedHomeAlert = useMemo(
    () => todayAlerts.find((ev) => ev.id === selectedHomeAlertId) || null,
    [todayAlerts, selectedHomeAlertId]
  );

  useEffect(() => {
    setHomeAlertSelection({});
    setSelectedHomeAlertId(null);
    setHomeCalloutOpen(false);
  }, [activeId]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;

    for (const m of alertMarkersRef.current) m.remove();
    alertMarkersRef.current = [];
    if (!showAlertsOnMap || !activeId) return;

    for (const ev of todayAlerts) {
      if (!homeAlertSelection[ev.id]) continue;
      const isHighlighted = selectedHomeAlertId === ev.id;
      const icon = getResolvedIcon(iconCatalog, alertIconIdFor(ev.type));
      const el = buildHighlightedAlertPin(
        icon,
        `${ev.label} · ${new Date(ev.timestamp).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })}`,
        prefs.reduce,
        isHighlighted
      );
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (selectedHomeAlertId === ev.id) {
          setHomeCalloutOpen((prev) => !prev);
        } else {
          setSelectedHomeAlertId(ev.id);
          setHomeCalloutOpen(true);
        }
      });
      alertMarkersRef.current.push(
        new maplibregl.Marker({ element: el, anchor: 'center' })
          .setLngLat([ev.lng, ev.lat])
          .addTo(map)
      );
    }
  }, [ready, showAlertsOnMap, activeId, todayAlerts, homeAlertSelection, selectedHomeAlertId, iconCatalog, prefs.reduce]);

  const homeAlertColumns: ColumnDef<HistoryEvent, unknown>[] = useMemo(
    () => [
      {
        id: 'alert',
        header: 'Alert',
        accessorFn: (ev) => `${ev.label} ${ev.details}`,
        cell: ({ row }) => {
          const ev = row.original;
          const icon = getResolvedIcon(iconCatalog, alertIconIdFor(ev.type));
          return (
            <div className="flex items-center gap-2">
              <span
                className="size-7 rounded-lg border border-line flex items-center justify-center shrink-0 p-1"
                style={{ backgroundColor: `${icon.color}16`, color: icon.color }}
              >
                <ManagedIconGlyph icon={icon} size={16} />
              </span>
              <div className="min-w-0">
                <div className="text-xs font-bold text-ink truncate">{ev.label}</div>
                <div className="text-[11px] text-subtle truncate">{ev.details}</div>
              </div>
            </div>
          );
        },
      },
      {
        id: 'time',
        header: 'Time',
        accessorFn: (ev) => ev.timestamp,
        cell: ({ row }) => (
          <span className="text-xs whitespace-nowrap">
            {new Date(row.original.timestamp).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
              hour12: prefs.clock === 'auto' ? undefined : prefs.clock === '12',
            })}
          </span>
        ),
      },
      {
        id: 'location',
        header: 'Location',
        accessorFn: (ev) => `${ev.lat.toFixed(4)}, ${ev.lng.toFixed(4)}`,
        cell: ({ row }) => (
          <span className="text-[11px] font-mono text-subtle">
            {row.original.lat.toFixed(5)}, {row.original.lng.toFixed(5)}
          </span>
        ),
      },
    ],
    [iconCatalog, prefs.clock]
  );

  const hasFixes = fixes.length > 0;
  useEffect(() => {
    if (!activeId) {
      centeredId.current = undefined;
      if (ready) fit(fixes);
    }
  }, [activeId, hasFixes, ready, query, filter, mode]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const src = map.getSource('osm') as maplibregl.RasterTileSource | undefined;
    const tilesByMode: Record<typeof mapStyleMode, string[]> = {
      voyager: [
        'https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png',
        'https://b.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png',
      ],
      osm: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      muted: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      dark: [
        'https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png',
        'https://b.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png',
      ],
    };
    if (src && 'setTiles' in src && typeof src.setTiles === 'function') {
      src.setTiles(tilesByMode[mapStyleMode]);
    }
    if (map.getLayer('osm-tiles')) {
      map.setPaintProperty('osm-tiles', 'raster-saturation', mapStyleMode === 'muted' ? -0.85 : 0);
      map.setPaintProperty('osm-tiles', 'raster-contrast', mapStyleMode === 'muted' ? -0.12 : 0);
    }
  }, [mapStyleMode, ready]);


  useEffect(() => {
    if (!ready) return;
    const source = mapRef.current?.getSource<maplibregl.GeoJSONSource>('active-route');
    if (!source) return;
    if (!showRoute || routePoints.length < 2) {
      source.setData({ type: 'FeatureCollection', features: [] });
      return;
    }
    source.setData({
      type: 'Feature',
      properties: {},
      geometry: { type: 'LineString', coordinates: routePoints.map((p) => [p.lng, p.lat]) },
    });
  }, [showRoute, routePoints, ready]);

  useEffect(() => {
    if (follow && selectedVehicle && located(selectedVehicle)) {
      const map = mapRef.current;
      if (!map) return;
      const center: [number, number] = [selectedVehicle.lng, selectedVehicle.lat];
      if (centeredId.current !== activeId) {
        map.easeTo({ center, zoom: 16, animate: !prefs.reduce });
        centeredId.current = activeId;
      } else {
        map.easeTo({ center, duration: prefs.reduce ? 0 : 650 });
      }
    }
  }, [
    activeId,
    selectedVehicle?.lat,
    selectedVehicle?.lng,
    selectedVehicle?.onDuty,
    follow,
    demo,
    phone,
    prefs.reduce,
    ready,
  ]);

  const labels = [
    'All',
    'Online',
    'Moving',
    'Stopped',
    'Stale',
    'Waiting',
    ...(totals.Offline || filter === 'Offline' ? ['Offline'] : []),
  ];
  const count = (label: string) => totals[label] ?? 0;
  function toggle(label: string) {
    setAttention(false);
    setFilter(filter === label ? 'All' : label);
    setSelectedVehicleId(null);
  }
  function age(iso: string) {
    if (!Number.isFinite(Date.parse(iso))) return 'Never';
    const sec = Math.max(0, Math.floor((now - Date.parse(iso)) / 1000));
    return sec < 60
      ? sec + 's ago'
      : sec < 3600
      ? Math.floor(sec / 60) + 'm ago'
      : sec < 86400
      ? Math.floor(sec / 3600) + 'h ago'
      : Math.floor(sec / 86400) + 'd ago';
  }
  const coords = (v: VehicleLiveState) =>
    located(v) ? v.lat.toFixed(5) + ', ' + v.lng.toFixed(5) : '—';
  const speed = (v: VehicleLiveState) =>
    online(v) && v.hasSpeed !== false && Number.isFinite(v.speedKmh)
      ? formatSpeed(Math.round(v.speedKmh))
      : '—';
  const battery = (v: VehicleLiveState) =>
    v.onDuty && Number.isFinite(v.batteryPct) ? v.batteryPct + '%' : '—';

  const icons = [RadioTower, Wifi, Navigation, Pause, Clock, MapPin, WifiOff];
  const columns: ColumnDef<VehicleLiveState, unknown>[] = [
    {
      header: 'Tracker',
      accessorKey: 'registrationNumber',
      cell: ({ row: { original: v } }) => {
        const resolved = getResolvedIcon(iconCatalog, vehicleIconById.get(v.vehicleId));
        return (
          <div className="device-row">
            <span
              className="device-icon"
              data-state={state(v)}
              title={resolved.name}
              style={{ color: resolved.color }}
            >
              <ManagedIconGlyph icon={resolved} size={15} />
            </span>
            <div>
              <strong title={v.registrationNumber}>{v.registrationNumber}</strong>
              <small
                title={[v.vehicleId, preview ? 'Demo' : names.get(v.vehicleId), coords(v)]
                  .filter(Boolean)
                  .join(' · ')}
              >
                {v.vehicleLabel || v.vehicleId}
              </small>
            </div>
          </div>
        );
      },
    },
    {
      header: 'Status',
      accessorFn: state,
      cell: ({ row: { original: v } }) => (
        <span className="tracker-state" data-state={state(v)}>
          {state(v)}
        </span>
      ),
    },
    {
      header: 'Speed',
      accessorFn: (v) => (online(v) && v.hasSpeed !== false ? v.speedKmh : undefined),
      sortUndefined: 'last',
      cell: ({ row }) => speed(row.original),
    },
    {
      header: 'Battery',
      accessorFn: (v) => (v.onDuty ? v.batteryPct : undefined),
      sortUndefined: 'last',
      cell: ({ row }) => battery(row.original),
    },
    {
      header: 'Updated',
      accessorFn: (v) => (v.onDuty ? Date.parse(v.lastSeenAt) : undefined),
      sortUndefined: 'last',
      cell: ({ row: { original: v } }) =>
        v.onDuty ? (
          <time title={new Date(v.lastSeenAt).toLocaleString()}>{age(v.lastSeenAt)}</time>
        ) : (
          'Never'
        ),
    },
  ];
  return (
    <section className="tracking" data-map-first={prefs.mapFirst} data-focus-map={focusMap}>
      <div ref={monitorToolsRef} className="space-y-2.5">
        <div className="gy-monitor-bar">
          <button
            type="button"
            className="gy-attention-btn"
            data-has-issues={issues.size > 0}
            aria-pressed={attention}
            onClick={() => {
              setAttention(!attention);
              setQuery('');
              setFilter('All');
              setSelectedVehicleId(null);
            }}
          >
            <AlertTriangle size={14} />
            <span>Needs attention</span>
            <span className="gy-attention-count">{issues.size}</span>
          </button>
          <button
            type="button"
            aria-pressed={prefs.mapFirst}
            onClick={() => update({ mapFirst: !prefs.mapFirst })}
          >
            <LayoutPanelLeft size={14} />
            <span>Map first</span>
          </button>
          <button
            type="button"
            aria-expanded={customize}
            onClick={() => setCustomize(!customize)}
          >
            <SlidersHorizontal size={14} />
            <span>Customize</span>
          </button>
          <button
            type="button"
            aria-pressed={focusMap}
            onClick={() => setFocusMap(!focusMap)}
          >
            {focusMap ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            <span>{focusMap ? 'Exit focus' : 'Focus map'}</span>
          </button>
        </div>

        {customize && !focusMap && (
          <div className="gy-customize" role="region" aria-label="Customize dashboard">
            <div className="gy-customize-head">
              <div>
                <strong>Customize cards &amp; thresholds</strong>
                <small>Applies to this browser only. Speed is measured in km/h.</small>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => update({ limits: defaultLimits, hiddenStats: [], mapFirst: false })}
                >
                  Restore defaults
                </button>
                <button
                  type="button"
                  className="gy-customize-close"
                  aria-label="Close customize panel"
                  onClick={() => setCustomize(false)}
                >
                  <X size={14} />
                  <span>Done</span>
                </button>
              </div>
            </div>

            <div className="gy-customize-row">
              <span className="gy-customize-label">Summary cards</span>
              <div className="gy-customize-checks">
                {labels.map((label) => (
                  <label key={label}>
                    <input
                      type="checkbox"
                      checked={!prefs.hiddenStats.includes(label)}
                      onChange={(e) =>
                        update({
                          hiddenStats: e.target.checked
                            ? prefs.hiddenStats.filter((x) => x !== label)
                            : [...prefs.hiddenStats, label],
                        })
                      }
                    />
                    {label}
                  </label>
                ))}
              </div>
            </div>

            <div className="gy-customize-row">
              <span className="gy-customize-label">Live attention thresholds</span>
              <div className="gy-customize-checks">
                {(['battery', 'speed', 'accuracy'] as const).map((key) => (
                  <label key={key}>
                    {{ battery: 'Battery ≤ %', speed: 'Speed > km/h', accuracy: 'GPS error > m' }[key]}
                    <input
                      type="number"
                      min={1}
                      max={key === 'battery' ? 100 : 999}
                      key={prefs.limits[key]}
                      defaultValue={prefs.limits[key]}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') e.currentTarget.blur();
                      }}
                      onBlur={(e) => {
                        if (e.target.validity.valid && e.target.value) {
                          update({ limits: { ...prefs.limits, [key]: e.target.valueAsNumber } });
                        } else {
                          e.target.value = String(prefs.limits[key]);
                        }
                      }}
                    />
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}

        {attention && !focusMap && (
          <div className="gy-issue-list" role="region" aria-label="Trackers needing attention">
            <div className="gy-customize-head">
              <div>
                <strong>Trackers needing attention ({issues.size})</strong>
                <small>Click a tracker below to highlight and follow it on the map.</small>
              </div>
              <button
                type="button"
                aria-label="Close attention panel"
                onClick={() => setAttention(false)}
              >
                <X size={14} />
                <span>Close</span>
              </button>
            </div>
            <div className="gy-issue-chips">
              {visible.length === 0 && (
                <span className="text-xs text-subtle">No matching trackers need attention.</span>
              )}
              {visible.map((v) => (
                <button
                  type="button"
                  key={v.vehicleId}
                  onClick={() => {
                    setSelectedVehicleId(v.vehicleId);
                    setFollow(true);
                  }}
                >
                  <AlertTriangle size={13} />
                  <b>{v.registrationNumber}</b>
                  <span>· {issues.get(v.vehicleId)?.join(' · ')}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="tracker-stats">
        {labels.map((l, i) => {
          if (prefs.hiddenStats.includes(l)) return null;
          const Icon = icons[i];
          return (
            <button key={l} data-state={l} aria-pressed={!attention && filter === l} onClick={() => toggle(l)}>
              <small>
                {l === 'All'
                  ? 'Total trackers'
                  : l === 'Waiting'
                  ? 'Awaiting GPS'
                  : l === 'Stale'
                  ? 'Stale GPS'
                  : l}
              </small>
              <strong>{count(l)}</strong>
              <Icon size={18} />
            </button>
          );
        })}
      </div>
      <div className="monitor-grid">
        <DataTable
          title={(preview ? 'Demo' : 'Trackers') + ' · ' + visible.length}
          liveRows
          icon={RadioTower}
          initialPageSize={25}
          topActions={
            publicPreview ? (
              <Link href="/signup" className="table-tool demo-switch">
                <FlaskConical size={14} />
                Create free account
              </Link>
            ) : (
              !phone && (
                <button className="table-tool demo-switch" aria-pressed={preview} onClick={switchDemo}>
                  <FlaskConical size={14} />
                  {preview ? 'Exit demo' : 'Try demo'}
                </button>
              )
            )
          }
          preferenceKey="gy.tracker.list"
          key={mode}
          columns={columns}
          data={visible}
          getRowId={(v) => v.vehicleId}
          activeRowId={activeId}
          onRowClick={(v) => {
            setSelectedVehicleId(v.vehicleId);
            setFollow(true);
          }}
          query={query}
          paginationFilter={attention ? 'Attention' : filter}
          onQuery={(q) => {
            setQuery(q);
            setSelectedVehicleId(null);
          }}
          searchPlaceholder="Search tracker, ID or fleet"
          emptyText={
            demo
              ? 'No matching demo trackers.'
              : connection === 'Connecting'
              ? 'Connecting to trackers…'
              : connection === 'Offline'
              ? 'Connection lost. Retrying…'
              : 'No matching trackers.'
          }
          filters={<TrackerFilter value={filter} labels={labels} totals={totals} change={toggle} />}
          exportRow={(v) => ({
            Tracker: v.registrationNumber,
            ID: v.vehicleId,
            Status: state(v),
            Speed: speed(v),
            Location: coords(v),
            Battery: battery(v),
            Seen: v.onDuty ? v.lastSeenAt : '',
          })}
        />
        <section id="tracker-map">
          <div className="tracker-tools">
            <h2>{preview ? 'Demo locations' : 'Live location'}</h2>
            {selectedVehicle && (
              <a
                href="#device-details"
                onClick={(e) => {
                  e.preventDefault();
                  document
                    .getElementById('device-details')
                    ?.scrollIntoView({ behavior: prefs.reduce ? 'instant' : 'smooth' });
                }}
              >
                View details ↓
              </a>
            )}
            <span role="status" data-live={!demo && connection === 'Live'}>
              {preview ? 'Sample data' : phone ? 'Simulation · No history saved' : connection}
            </span>
            <button
              disabled={!hasFixes}
              onClick={() => {
                setFollow(false);
                fit(fixes);
              }}
            >
              Fit all
            </button>
            {selectedVehicle && located(selectedVehicle) && (
              <button
                onClick={() => {
                  setFollow(true);
                  mapRef.current?.easeTo({
                    center: [selectedVehicle.lng, selectedVehicle.lat],
                    zoom: 16,
                    animate: !prefs.reduce,
                  });
                }}
              >
                Recenter
              </button>
            )}
            {selectedVehicle && located(selectedVehicle) && (
              <button aria-pressed={follow} onClick={() => setFollow(!follow)}>
                <LocateFixed size={15} /> Follow
              </button>
            )}
            {!demo && (
              <button type="button" onClick={() => setOverlaysOpen(true)}>
                <MapPin size={14} /> Places &amp; Zones ({landmarks.length + geofences.length})
              </button>
            )}
          </div>
          {!demo && !publicPreview && (
            <MapOverlaysDrawer
              open={overlaysOpen}
              onClose={() => setOverlaysOpen(false)}
              landmarks={landmarks}
              geofences={geofences}
              defaultCenter={
                selectedVehicle && located(selectedVehicle)
                  ? { lat: selectedVehicle.lat, lng: selectedVehicle.lng }
                  : { lat: 27.1767, lng: 78.0081 }
              }
              onChanged={loadOverlays}
              onFocusCoords={(lat, lng) => {
                setFollow(false);
                mapRef.current?.easeTo({ center: [lng, lat], zoom: 15, animate: !prefs.reduce });
              }}
            />
          )}
          <div className="relative flex-1 min-h-[360px] flex flex-col">
            <div className="tracker-canvas flex-1 min-h-[360px] w-full" ref={mapContainerRef} />
            {showAlertsOnMap && selectedHomeAlert && Boolean(homeAlertSelection[selectedHomeAlert.id]) && (
              <MapAlertCallout
                map={mapRef.current}
                ready={ready}
                alert={selectedHomeAlert}
                icon={getResolvedIcon(iconCatalog, alertIconIdFor(selectedHomeAlert.type))}
                open={homeCalloutOpen}
                formattedTime={new Date(selectedHomeAlert.timestamp).toLocaleString(prefs.date, {
                  hour12: prefs.clock === 'auto' ? undefined : prefs.clock === '12',
                })}
                onClose={() => setHomeCalloutOpen(false)}
              />
            )}
            {/* Top-left Map Options icon button */}
            <div className="absolute top-3 left-3 z-20 flex flex-col items-start gap-2">
              <button
                type="button"
                title="Map options (panning & route)"
                aria-label="Map options"
                aria-expanded={mapMenuOpen}
                onClick={() => setMapMenuOpen((v) => !v)}
                className="inline-flex items-center justify-center size-9 rounded-xl bg-surface/95 border border-line text-ink shadow-md backdrop-blur-xs hover:border-primary cursor-pointer"
              >
                <SlidersHorizontal size={16} className="text-primary" />
              </button>
              {mapMenuOpen && (
                <div className="w-60 rounded-2xl bg-surface/95 border border-line p-3 shadow-xl backdrop-blur-xs space-y-2.5 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      const next = !follow;
                      setFollow(next);
                      if (next && selectedVehicle && located(selectedVehicle)) {
                        mapRef.current?.easeTo({
                          center: [selectedVehicle.lng, selectedVehicle.lat],
                          zoom: Math.max(mapRef.current.getZoom(), 15),
                          animate: !prefs.reduce,
                        });
                      }
                    }}
                    className={`w-full text-left px-2.5 py-2 rounded-lg border font-semibold cursor-pointer ${
                      follow
                        ? 'bg-primary text-on-primary border-primary'
                        : 'bg-canvas text-ink border-line'
                    }`}
                  >
                    Panning: {follow ? 'Auto-follow vehicle' : 'Free pan'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowRoute((v) => !v)}
                    className={`w-full text-left px-2.5 py-2 rounded-lg border font-semibold cursor-pointer ${
                      showRoute
                        ? 'bg-primary text-on-primary border-primary'
                        : 'bg-canvas text-ink border-line'
                    }`}
                  >
                    Today&apos;s route line: {showRoute ? 'ON' : 'OFF'}
                  </button>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowAlertsOnMap((v) => !v)}
                      className={`px-2 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                        showAlertsOnMap
                          ? 'bg-primary text-on-primary border-primary'
                          : 'bg-canvas text-ink border-line'
                      }`}
                    >
                      Alerts: {showAlertsOnMap ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowLandmarksOnMap((v) => !v)}
                      className={`px-2 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                        showLandmarksOnMap
                          ? 'bg-primary text-on-primary border-primary'
                          : 'bg-canvas text-ink border-line'
                      }`}
                    >
                      Places: {showLandmarksOnMap ? 'ON' : 'OFF'}
                    </button>
                  </div>
                  <div className="space-y-1">
                    <span className="block text-[11px] font-semibold text-subtle">Map color</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          ['osm', 'OSM Color'],
                          ['voyager', 'Streets HD'],
                          ['muted', 'Muted'],
                          ['dark', 'Dark'],
                        ] as const
                      ).map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setMapStyleMode(id)}
                          className={`px-2 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                            mapStyleMode === id
                              ? 'bg-primary text-on-primary border-primary'
                              : 'bg-canvas text-ink border-line'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
            {!mapUnavailable && (!activeId || !selectedVehicle || !located(selectedVehicle)) && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
                <div className="rounded-xl bg-surface/95 border border-line px-4 py-2.5 text-xs font-semibold text-ink shadow-md backdrop-blur-xs">
                  {!activeId || !selectedVehicle
                    ? 'Select a tracker from the table to view it on the map'
                    : 'No live GPS data for this tracker yet'}
                </div>
              </div>
            )}
          </div>
          <p className="text-xs text-subtle mt-2">
            {mapUnavailable ? (
              'Map unavailable. Enable WebGL to view locations.'
            ) : !activeId || !selectedVehicle ? (
              'Select a tracker row in the table to show its live location.'
            ) : !located(selectedVehicle) ? (
              'No live GPS fix for the selected tracker.'
            ) : !hasFixes ? (
              'No GPS locations available.'
            ) : !tiles ? (
              'Waiting for map tiles…'
            ) : (
              <span className="map-key">
                {['Moving', 'Stopped', 'Stale', 'Offline'].map((l) => (
                  <span data-state={l} key={l}>
                    {l}
                  </span>
                ))}
              </span>
            )}
          </p>
        </section>
      </div>
      <section id="device-details" key={activeId}>
        {selectedVehicle ? (
          <>
            <div className="tracker-tools">
              <h2>{selectedVehicle.registrationNumber}</h2>
              <span className="tracker-state" data-state={state(selectedVehicle)}>
                {state(selectedVehicle)}
              </span>
              {!demo && located(selectedVehicle) && (
                <a
                  target="_blank"
                  rel="noreferrer"
                  href={'https://www.google.com/maps/dir/?api=1&destination=' + coords(selectedVehicle)}
                >
                  Directions
                </a>
              )}
              {!demo && canReadHistory && activeId && (
                <button
                  type="button"
                  onClick={() => {
                    if (onOpenHistory) {
                      onOpenHistory(activeId);
                    } else {
                      const url = new URL(location.href);
                      url.searchParams.set('vehicle', activeId);
                      url.hash = 'history';
                      history.replaceState(null, '', url);
                      window.dispatchEvent(new HashChangeEvent('hashchange'));
                    }
                  }}
                >
                  History
                </button>
              )}
              {!demo && activeId && (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const res = await apiFetch(
                        `${API_BASE}/v1/vehicles/${encodeURIComponent(activeId)}/share`,
                        { method: 'POST' }
                      );
                      if (!res.ok) return;
                      const json = await res.json();
                      const url = `${window.location.origin}/track/${json.token}`;
                      await navigator.clipboard?.writeText(url);
                      setShareCopied(true);
                      setTimeout(() => setShareCopied(false), 2500);
                    } catch {}
                  }}
                >
                  <Share2 size={14} /> {shareCopied ? 'Link copied!' : 'Share live link'}
                </button>
              )}
              <button
                onClick={() => {
                  setSelectedVehicleId(null);
                  const url = new URL(location.href);
                  url.searchParams.delete('vehicle');
                  history.replaceState(null, '', url);
                }}
              >
                <X size={15} /> Clear selection
              </button>
            </div>
            <p className="text-xs text-subtle">
              {selectedVehicle.vehicleLabel} · {activeId} ·{' '}
              {selectedVehicle.onDuty
                ? 'Last fix ' + new Date(selectedVehicle.lastSeenAt).toLocaleString()
                : 'Waiting for first GPS fix'}
            </p>
          </>
        ) : (
          <h2>Tracker analytics</h2>
        )}
        <TrackerAnalytics
          vehicle={selectedVehicle}
          points={routePoints}
          message={historyNotice}
          speed={selectedVehicle ? speed(selectedVehicle) : '—'}
          battery={selectedVehicle ? battery(selectedVehicle) : '—'}
          speedUnit={speedUnit}
        />
        {selectedVehicle && todayAlerts.length > 0 && (
          <div className="mt-4 [&_.portal-table]:!h-[320px] [&_.portal-table]:!min-h-[280px]">
            <DataTable<HistoryEvent>
              title={`Today's Alerts (${todayAlerts.length})`}
              preferenceKey="gy.home.alerts"
              data={todayAlerts}
              columns={homeAlertColumns}
              getRowId={(ev) => ev.id}
              features={['search', 'export', 'pagination', 'sort', 'selection']}
              initialPageSize={10}
              compact
              selectable
              rowSelection={homeAlertSelection}
              onRowSelectionChange={(next) => {
                setHomeAlertSelection(next);
                if (selectedHomeAlertId && !next[selectedHomeAlertId]) {
                  setHomeCalloutOpen(false);
                }
              }}
              activeRowId={selectedHomeAlertId}
              onRowClick={(ev) => {
                setSelectedHomeAlertId(ev.id);
                setShowAlertsOnMap(true);
                if (homeAlertSelection[ev.id]) {
                  setHomeCalloutOpen(true);
                }
                setFollow(false);
                mapRef.current?.easeTo({
                  center: [ev.lng, ev.lat],
                  zoom: Math.max(mapRef.current?.getZoom() ?? 14, 15),
                  animate: !prefs.reduce,
                });
              }}
              topActions={
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const next: RowSelectionState = {};
                      for (const ev of todayAlerts) next[ev.id] = true;
                      setHomeAlertSelection(next);
                    }}
                    className="table-tool"
                  >
                    Select all
                  </button>
                  <button
                    type="button"
                    disabled={Object.keys(homeAlertSelection).every((k) => !homeAlertSelection[k])}
                    onClick={() => {
                      setHomeAlertSelection({});
                      setHomeCalloutOpen(false);
                    }}
                    className="table-tool"
                  >
                    Deselect all
                  </button>
                </div>
              }
              searchPlaceholder="Search today's alerts..."
              exportRow={(ev) => ({
                Time: ev.timestamp,
                Alert: ev.label,
                Details: ev.details,
                Lat: ev.lat,
                Lng: ev.lng,
              })}
            />
          </div>
        )}
      </section>
    </section>
  );
}
