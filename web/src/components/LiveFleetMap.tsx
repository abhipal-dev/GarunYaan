'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DataTable } from './ui/DataTable';
import type { LicensedVehicle } from '@shared/types';
import type { ColumnDef } from '@tanstack/react-table';
import { TrackerAnalytics as Charts } from './TrackerAnalytics';
import { usePreferences } from './Preferences';
import { RecordDrawer } from './ui/RecordDrawer';
import { apiFetch, API_BASE } from '@/lib/session';
import maplibregl from 'maplibre-gl';
import type { TelemetryPoint, VehicleLiveState } from '@shared/types';

import { useLiveVehicles } from '@/lib/useLiveVehicles';
import { previewFleet, previewHistory } from '@/lib/fleetPreview';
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
  Clock,
  MapPin,
  WifiOff,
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
  Stopped: '#dc3545',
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
}: {
  registry: LicensedVehicle[];
  liveOnly?: boolean;
  canReadHistory?: boolean;
  speedUnit?: 'kmh' | 'mph';
}) {
  const { prefs } = usePreferences();
  const [showRoute, setShowRoute] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const time = (iso: string) =>
    new Date(iso).toLocaleTimeString(undefined, {
      hour12: prefs.clock === 'auto' ? undefined : prefs.clock === '12',
    });
  const formatSpeed = (kmh: number) =>
    speedUnit === 'mph' ? Math.round(kmh / 1.609344) + ' mph' : kmh + ' km/h';
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const centeredId = useRef<string | undefined>(undefined);

  const [mode, setMode] = useState('live');
  const [sample, setSample] = useState<VehicleLiveState | null>(null);
  const preview = mode === 'preview';
  const phone = !liveOnly && mode === 'phone';
  useEffect(() => {
    const readMode = () => {
      const hash = window.location.hash;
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
  }, [liveOnly]);
  const demo = phone || preview;
  const { live, connection } = useLiveVehicles(!demo);
  const switchDemo = () => {
    const next = preview ? 'live' : 'preview';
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
  const [route, setRoute] = useState<{ id: string; points: TelemetryPoint[]; error?: boolean } | null>(
    null
  );

  const [mapUnavailable, setMapUnavailable] = useState(false);
  const [tiles, setTiles] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [follow, setFollow] = useState(true);
  useEffect(() => {
    setFollow(true);
    setFilter('All');
    setQuery('');
    setRoute(null);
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
  const visible = useMemo(
    () =>
      vehicles.filter(
        (v) =>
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
    [vehicles, states, filter, term, names]
  );
  const selectedVehicle = visible.find((v) => v.vehicleId === selectedVehicleId);
  const activeId = selectedVehicle?.vehicleId;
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
  const historyTick = Math.floor(now / 15000);
  const lastReceived = useRef('');
  const latestFix = useRef<string | undefined>(undefined);
  useEffect(() => {
    latestFix.current = selectedVehicle?.lastSeenAt;
  }, [selectedVehicle?.lastSeenAt]);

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
            attribution:
              '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
          },
        },
        layers: [
          {
            id: 'osm-tiles',
            type: 'raster',
            source: 'osm',
            paint: { 'raster-saturation': -0.85, 'raster-contrast': -0.12 },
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

  const fixes = useMemo(() => visible.filter(located), [visible]);
  function fit(points: { lng: number; lat: number }[]) {
    const bounds = new maplibregl.LngLatBounds();
    points.forEach((p) => bounds.extend([p.lng, p.lat]));
    if (!bounds.isEmpty())
      mapRef.current?.fitBounds(bounds, { padding: 55, maxZoom: 15, animate: !prefs.reduce });
  }
  useEffect(() => {
    if (!ready) return;

    const features = fixes.map((v) => ({
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [v.lng, v.lat] },
      properties: { id: v.vehicleId, color: markerColors[state(v)], opacity: activeId ? 0.55 : 1 },
    }));
    const focused = features.find((f) => f.properties.id === activeId);
    const map = mapRef.current;
    map
      ?.getSource<maplibregl.GeoJSONSource>('focus')
      ?.setData({ type: 'FeatureCollection', features: focused ? [focused] : [] });
    map?.getSource<maplibregl.GeoJSONSource>('trackers')?.setData({
      type: 'FeatureCollection',
      features: focused ? features.filter((f) => f !== focused) : features,
    });
  }, [fixes, activeId, ready, states]);
  const hasFixes = fixes.length > 0;
  useEffect(() => {
    if (!activeId) {
      centeredId.current = undefined;
      if (ready) fit(fixes);
    }
  }, [activeId, hasFixes, ready, query, filter, mode]);
  useEffect(() => {
    setHistoryOpen(false);
    setShowRoute(false);
  }, [activeId]);
  useEffect(() => {
    lastReceived.current = '';
    setRoute(null);
  }, [activeId, demo, canReadHistory]);

  useEffect(() => {
    if (!canReadHistory || !activeId || demo) return;
    const fix = activeId + ':' + latestFix.current;
    if (lastReceived.current === fix) return;
    const controller = new AbortController();
    apiFetch(API_BASE + '/v1/vehicles/' + encodeURIComponent(activeId) + '/route', {
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) throw Error();
        const data = await res.json();
        if (!Array.isArray(data.points)) throw Error();
        if (!controller.signal.aborted) {
          lastReceived.current = fix;
          setRoute({ id: activeId, points: data.points });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setRoute({ id: activeId, points: [], error: true });
      });
    return () => controller.abort();
  }, [canReadHistory, activeId, historyTick, demo]);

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
        if (phone && map.getCenter().distanceTo(maplibregl.LngLat.convert(center)) < 85) return;
        map.easeTo({ center, duration: prefs.reduce ? 0 : 450 });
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
      cell: ({ row: { original: v } }) => (
        <div className="device-row">
          <span className="device-icon" data-state={state(v)}>
            <RadioTower size={15} />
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
      ),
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
    <section className="tracking">
      {historyOpen && (
        <RecordDrawer
          title="Route history"
          close={() => setHistoryOpen(false)}
          sections={{
            'Recorded fixes': (
              <div>
                <p className="mb-4">
                  {selectedVehicle?.registrationNumber} · {routePoints.length} points
                </p>
                {historyNotice && <p>{historyNotice}</p>}
                {routePoints
                  .slice()
                  .reverse()
                  .map((pt, i) => (
                    <div key={i} className="py-3 border-b border-line">
                      <strong>
                        {new Date(pt.recordedAt).toLocaleDateString(prefs.date)} · {time(pt.recordedAt)}
                      </strong>
                      <p className="text-xs font-mono mt-1">
                        {pt.lat.toFixed(5)}, {pt.lng.toFixed(5)} · {formatSpeed(pt.speedKmh)}
                      </p>
                    </div>
                  ))}
              </div>
            ),
          }}
        />
      )}

      <div className="tracker-stats">
        {labels.map((l, i) => {
          const Icon = icons[i];
          return (
            <button key={l} data-state={l} aria-pressed={filter === l} onClick={() => toggle(l)}>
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
            !phone && (
              <button className="table-tool demo-switch" aria-pressed={preview} onClick={switchDemo}>
                <FlaskConical size={14} />
                {preview ? 'Exit demo' : 'Try demo'}
              </button>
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
          paginationFilter={filter}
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
          </div>
          <div className="tracker-canvas" ref={mapContainerRef} />
          <p className="text-xs text-subtle mt-2">
            {mapUnavailable ? (
              'Map unavailable. Enable WebGL to view locations.'
            ) : selectedVehicle && !located(selectedVehicle) ? (
              'No GPS fix for this tracker. Showing other available locations.'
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
              {!demo && canReadHistory && (
                <button onClick={() => setHistoryOpen(true)}>Route history</button>
              )}
              {routePoints.length > 1 && (
                <button
                  aria-pressed={showRoute}
                  onClick={() => {
                    setShowRoute(!showRoute);
                    if (!showRoute) {
                      setFollow(false);
                      fit(routePoints);
                    }
                  }}
                >
                  {showRoute ? 'Hide route' : 'Show route'}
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
      </section>
    </section>
  );
}
