'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import type { ColumnDef, RowSelectionState } from '@tanstack/react-table';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Gauge,
  History as HistoryIcon,
  Info,
  List,
  LocateFixed,
  Navigation,
  Pause,
  Play,
  RefreshCw,
  Route,
  ShieldAlert,
  SlidersHorizontal,
  TrendingUp,
  X,
} from 'lucide-react';
import type {
  GeofenceZone,
  HistoryEvent,
  HistoryPacket,
  LandmarkPin,
  LicensedVehicle,
  TelemetryPoint,
  TripPacket,
  VehicleHistoryResponse,
} from '@shared/types';
import { API_BASE, apiFetch } from '@/lib/session';
import {
  alertIconIdFor,
  buildHighlightedAlertPin,
  getResolvedIcon,
  useIconLibrary,
} from '@/lib/iconLibrary';
import { usePreferences } from '@/components/Preferences';
import { ManagedIconGlyph } from '@/components/IconManagerSection';
import { CommonTrackersTable } from '@/components/CommonTrackersTable';
import { MapAlertCallout } from '@/components/MapAlertCallout';
import { DataTable } from '@/components/ui/DataTable';
import { Trend } from '@/components/TrackerAnalytics';

type HistoryTab = 'info' | 'trips' | 'events' | 'charts' | 'logs';
type DatePreset = 'today' | 'yesterday' | '7d' | 'custom';
type MapStyleMode = 'osm' | 'voyager' | 'muted' | 'dark';

function toLocalInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    date.getFullYear() +
    '-' +
    pad(date.getMonth() + 1) +
    '-' +
    pad(date.getDate()) +
    'T' +
    pad(date.getHours()) +
    ':' +
    pad(date.getMinutes())
  );
}

function getPresetBounds(preset: Exclude<DatePreset, 'custom'>): { from: string; to: string } {
  const now = new Date();
  const start = new Date(now);
  const end = new Date(now);
  if (preset === 'yesterday') {
    start.setDate(start.getDate() - 1);
    end.setDate(end.getDate() - 1);
  } else if (preset === '7d') {
    start.setDate(start.getDate() - 6);
  }
  start.setHours(0, 0, 0, 0);
  end.setHours(23, 59, 0, 0);
  return { from: toLocalInputValue(start), to: toLocalInputValue(end) };
}

function formatDuration(totalSec: number): string {
  if (totalSec < 60) return `${totalSec}s`;
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return secs > 0 && mins < 5 ? `${mins}m ${secs}s` : `${mins}m`;
}

interface HistorySectionProps {
  vehicles: LicensedVehicle[];
  initialVehicleId?: string;
  onMessage?: (text: string, isError?: boolean) => void;
}

export function HistorySection({ vehicles, initialVehicleId, onMessage }: HistorySectionProps) {
  const { prefs } = usePreferences();
  const { icons } = useIconLibrary();

  const [selectedId, setSelectedId] = useState<string>(() => {
    if (initialVehicleId && vehicles.some((v) => v.vehicleId === initialVehicleId)) {
      return initialVehicleId;
    }
    if (typeof window !== 'undefined') {
      const param = new URLSearchParams(window.location.search).get('vehicle');
      if (param && vehicles.some((v) => v.vehicleId === param)) return param;
    }
    return vehicles[0]?.vehicleId || '';
  });

  useEffect(() => {
    if (initialVehicleId && vehicles.some((v) => v.vehicleId === initialVehicleId)) {
      setSelectedId(initialVehicleId);
      return;
    }
    if (!selectedId && vehicles.length > 0) {
      setSelectedId(vehicles[0].vehicleId);
    }
  }, [initialVehicleId, vehicles, selectedId]);

  const initialBounds = useMemo(() => getPresetBounds('today'), []);
  const [preset, setPreset] = useState<DatePreset>('today');
  const [fromLocal, setFromLocal] = useState(initialBounds.from);
  const [toLocal, setToLocal] = useState(initialBounds.to);
  const [minStopSec, setMinStopSec] = useState(120);
  const [overspeedKmh] = useState(80);

  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<VehicleHistoryResponse | null>(null);
  const [landmarks, setLandmarks] = useState<LandmarkPin[]>([]);
  const [geofences, setGeofences] = useState<GeofenceZone[]>([]);
  const [resolvedAddresses, setResolvedAddresses] = useState<Record<string, string>>({});

  const [leftTab, setLeftTab] = useState<HistoryTab>('trips');
  const [packetFilter, setPacketFilter] = useState<'all' | 'trip' | 'stop'>('all');
  const [selectedPacketId, setSelectedPacketId] = useState<string | null>(null);
  const [alertSelection, setAlertSelection] = useState<RowSelectionState>({});
  const [selectedAlertId, setSelectedAlertId] = useState<string | null>(null);
  const [alertCalloutOpen, setAlertCalloutOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  // Map options popover state
  const [mapMenuOpen, setMapMenuOpen] = useState(false);
  const [mapStyleMode, setMapStyleMode] = useState<MapStyleMode>('osm');
  const [showRouteLine, setShowRouteLine] = useState(true);
  const [showStopsOnMap, setShowStopsOnMap] = useState(true);
  const [showAlertsOnMap, setShowAlertsOnMap] = useState(true);
  const [showLandmarksOnMap, setShowLandmarksOnMap] = useState(prefs.mapShowLandmarks);
  useEffect(() => {
    setShowLandmarksOnMap(prefs.mapShowLandmarks);
  }, [prefs.mapShowLandmarks]);

  const [mapReady, setMapReady] = useState(false);
  const [followPlayback, setFollowPlayback] = useState(true);
  const [playIndex, setPlayIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [playRate, setPlayRate] = useState<1 | 2 | 5 | 10>(2);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const vehicleMarkerRef = useRef<maplibregl.Marker | null>(null);
  const staticMarkersRef = useRef<maplibregl.Marker[]>([]);
  const alertMarkersRef = useRef<maplibregl.Marker[]>([]);

  const activeVehicle = useMemo(
    () => vehicles.find((v) => v.vehicleId === selectedId) || null,
    [vehicles, selectedId]
  );

  const points = history?.points ?? [];
  const packets = history?.packets ?? [];
  const events = history?.events ?? [];
  const summary = history?.summary;

  const selectedPacket = useMemo(
    () => packets.find((p) => p.id === selectedPacketId) || null,
    [packets, selectedPacketId]
  );

  const selectedAlert = useMemo(
    () => events.find((e) => e.id === selectedAlertId) || null,
    [events, selectedAlertId]
  );

  const visiblePackets = useMemo(() => {
    if (packetFilter === 'all') return packets;
    return packets.filter((p) => p.type === packetFilter);
  }, [packets, packetFilter]);

  const miles = prefs.unit === 'mph' || prefs.distanceUnit === 'mi';
  const formatSpeed = useCallback(
    (kmh: number) => (prefs.unit === 'mph' ? `${Math.round(kmh / 1.609344)} mph` : `${kmh} km/h`),
    [prefs.unit]
  );
  const formatDist = useCallback(
    (km: number) => (miles ? `${(km * 0.621371).toFixed(2)} mi` : `${km.toFixed(2)} km`),
    [miles]
  );
  const formatTime = useCallback(
    (iso: string) =>
      new Date(iso).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        hour12: prefs.clock === 'auto' ? undefined : prefs.clock === '12',
      }),
    [prefs.clock]
  );
  const formatDateTime = useCallback(
    (iso: string) =>
      new Date(iso).toLocaleString(prefs.date, {
        hour12: prefs.clock === 'auto' ? undefined : prefs.clock === '12',
      }),
    [prefs.date, prefs.clock]
  );

  const applyPreset = (next: Exclude<DatePreset, 'custom'>) => {
    const bounds = getPresetBounds(next);
    setPreset(next);
    setFromLocal(bounds.from);
    setToLocal(bounds.to);
  };

  const fetchHistory = useCallback(async () => {
    if (!selectedId) return;
    setLoading(true);
    setPlaying(false);
    setSelectedPacketId(null);
    setAlertSelection({});
    setSelectedAlertId(null);
    setAlertCalloutOpen(false);
    setPlayIndex(0);
    try {
      const fromIso = fromLocal ? new Date(fromLocal).toISOString() : '';
      const toIso = toLocal ? new Date(toLocal).toISOString() : '';
      const qs = new URLSearchParams({
        from: fromIso,
        to: toIso,
        minStopSec: String(minStopSec),
        overspeedKmh: String(overspeedKmh),
      });
      const [histRes, lmRes, gfRes] = await Promise.all([
        apiFetch(`${API_BASE}/v1/vehicles/${encodeURIComponent(selectedId)}/history?${qs}`),
        apiFetch(`${API_BASE}/v1/landmarks`),
        apiFetch(`${API_BASE}/v1/geofences`),
      ]);
      if (histRes.ok) {
        const json = (await histRes.json()) as VehicleHistoryResponse;
        setHistory(json);
      } else {
        const errJson = await histRes.json().catch(() => ({}));
        onMessage?.(errJson.error || 'Unable to load tracker history.', true);
      }
      if (lmRes.ok) {
        const lj = await lmRes.json();
        setLandmarks(lj.landmarks || []);
      }
      if (gfRes.ok) {
        const gj = await gfRes.json();
        setGeofences(gj.geofences || []);
      }
    } catch {
      onMessage?.('Cannot reach backend tracking service.', true);
    } finally {
      setLoading(false);
    }
  }, [selectedId, fromLocal, toLocal, minStopSec, overspeedKmh, onMessage]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const lookupStreetAddress = useCallback(async (packetId: string, lat: number, lng: number) => {
    try {
      setResolvedAddresses((prev) => ({ ...prev, [packetId]: 'Resolving address...' }));
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`
      );
      if (!res.ok) throw new Error();
      const data = await res.json();
      setResolvedAddresses((prev) => ({
        ...prev,
        [packetId]: data.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      }));
    } catch {
      setResolvedAddresses((prev) => ({
        ...prev,
        [packetId]: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      }));
    }
  }, []);

  // Initialize MapLibre Playback Stage (default OSM Color)
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: {
        version: 8,
        sources: {
          osm: {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '&copy; OpenStreetMap contributors',
          },
        },
        layers: [{ id: 'osm-tiles', type: 'raster', source: 'osm' }],
      },
      center: [78.0081, 27.1767],
      zoom: 12,
    });
    map.addControl(new maplibregl.NavigationControl(), 'top-right');
    map.addControl(new maplibregl.FullscreenControl(), 'top-right');
    map.addControl(new maplibregl.ScaleControl({ unit: miles ? 'imperial' : 'metric' }), 'bottom-left');

    const resize = new ResizeObserver(() => map.resize());
    resize.observe(mapContainerRef.current);

    map.once('style.load', () => {
      map.addSource('history-geofences', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addLayer({
        id: 'history-geofence-fill',
        type: 'fill',
        source: 'history-geofences',
        paint: { 'fill-color': '#7047ff', 'fill-opacity': 0.12 },
      });
      map.addLayer({
        id: 'history-geofence-line',
        type: 'line',
        source: 'history-geofences',
        paint: { 'line-color': '#7047ff', 'line-width': 2, 'line-dasharray': [2, 2] },
      });

      map.addSource('history-route', {
        type: 'geojson',
        data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [] } },
      });
      map.addLayer({
        id: 'history-route-line',
        type: 'line',
        source: 'history-route',
        paint: { 'line-color': '#2563eb', 'line-width': 4, 'line-opacity': 0.8 },
      });

      map.addSource('history-trip-highlight', {
        type: 'geojson',
        data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [] } },
      });
      map.addLayer({
        id: 'history-trip-highlight-line',
        type: 'line',
        source: 'history-trip-highlight',
        paint: { 'line-color': '#e11d48', 'line-width': 6, 'line-opacity': 0.95 },
      });

      setMapReady(true);
    });

    map.on('dragstart', () => setFollowPlayback(false));
    mapRef.current = map;

    return () => {
      resize.disconnect();
      for (const m of staticMarkersRef.current) m.remove();
      staticMarkersRef.current = [];
      for (const m of alertMarkersRef.current) m.remove();
      alertMarkersRef.current = [];
      vehicleMarkerRef.current?.remove();
      vehicleMarkerRef.current = null;
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, [miles]);

  // Map Style Mode Switcher
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;
    const src = map.getSource('osm') as maplibregl.RasterTileSource | undefined;
    const tilesByMode: Record<MapStyleMode, string[]> = {
      osm: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      voyager: [
        'https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png',
        'https://b.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png',
      ],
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
  }, [mapStyleMode, mapReady]);

  const fitBoundsTo = useCallback(
    (pts: { lat: number; lng: number }[]) => {
      const map = mapRef.current;
      if (!map || !pts.length) return;
      const bounds = new maplibregl.LngLatBounds();
      pts.forEach((p) => bounds.extend([p.lng, p.lat]));
      if (!bounds.isEmpty()) {
        map.fitBounds(bounds, { padding: 55, maxZoom: 16, animate: !prefs.reduce });
      }
    },
    [prefs.reduce]
  );

  // Sync Route Polylines, Stop Pins, ONLY Selected Alert Pin, Landmarks & Geofences
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;

    const fullSrc = map.getSource<maplibregl.GeoJSONSource>('history-route');
    const tripSrc = map.getSource<maplibregl.GeoJSONSource>('history-trip-highlight');
    const gfSrc = map.getSource<maplibregl.GeoJSONSource>('history-geofences');

    if (fullSrc) {
      fullSrc.setData({
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates: showRouteLine && points.length >= 2 ? points.map((p) => [p.lng, p.lat]) : [],
        },
      });
    }
    if (map.getLayer('history-route-line')) {
      map.setPaintProperty('history-route-line', 'line-opacity', selectedPacket?.type === 'trip' ? 0.28 : 0.85);
    }

    if (tripSrc) {
      const seg =
        selectedPacket && selectedPacket.type === 'trip'
          ? points.slice(selectedPacket.startIndex, selectedPacket.endIndex + 1)
          : [];
      tripSrc.setData({
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates: seg.length >= 2 ? seg.map((p) => [p.lng, p.lat]) : [],
        },
      });
    }

    for (const m of staticMarkersRef.current) m.remove();
    staticMarkersRef.current = [];

    if (gfSrc) {
      if (!showLandmarksOnMap) {
        gfSrc.setData({ type: 'FeatureCollection', features: [] });
      } else {
        const ringFeatures = geofences.map((zone) => {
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
        gfSrc.setData({ type: 'FeatureCollection', features: ringFeatures });
      }
    }

    const addBadgePin = (
      lng: number,
      lat: number,
      text: string,
      bg: string,
      title: string,
      onClick?: () => void
    ) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.title = title;
      btn.textContent = text;
      btn.style.cssText = `min-width:24px;height:24px;padding:0 5px;border-radius:9999px;background:${bg};color:#fff;font-size:11px;font-weight:700;border:2px solid #fff;box-shadow:0 2px 6px rgba(15,23,42,0.35);cursor:pointer;display:flex;align-items:center;justify-content:center;`;
      if (onClick) btn.addEventListener('click', onClick);
      staticMarkersRef.current.push(
        new maplibregl.Marker({ element: btn, anchor: 'center' }).setLngLat([lng, lat]).addTo(map)
      );
    };

    // Start & End markers
    if (points.length >= 1) {
      const startPt = points[0];
      const endPt = points[points.length - 1];
      addBadgePin(startPt.lng, startPt.lat, 'S', '#059669', `Start · ${formatTime(startPt.recordedAt)}`);
      if (points.length > 1) {
        addBadgePin(endPt.lng, endPt.lat, 'E', '#334155', `End · ${formatTime(endPt.recordedAt)}`);
      }
    }

    // Stop Packet markers
    if (showStopsOnMap) {
      for (const pk of packets) {
        if (pk.type === 'stop') {
          addBadgePin(
            pk.lng,
            pk.lat,
            `P${pk.stopNumber}`,
            '#d97706',
            `Stop #${pk.stopNumber} · ${formatDuration(pk.durationSec)}${
              pk.placeName ? ' · ' + pk.placeName : ''
            }`,
            () => {
              setLeftTab('trips');
              setSelectedPacketId(pk.id);
              setPlaying(false);
              setPlayIndex(pk.startIndex);
            }
          );
        }
      }
    }

    // Landmark PNG markers
    if (showLandmarksOnMap) {
      for (const lm of landmarks) {
        const icon = getResolvedIcon(icons, lm.iconId);
        const el = document.createElement('div');
        el.title = lm.name;
        el.innerHTML = `<img src="${icon.imageUrl || '/images/icons/warehouse.png'}" width="24" height="24" style="width:24px;height:24px;object-fit:contain;filter:drop-shadow(0 2px 4px rgba(15,23,42,0.4));" alt="" />`;
        staticMarkersRef.current.push(
          new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat([lm.lng, lm.lat]).addTo(map)
        );
      }
    }

    if (selectedPacket) {
      if (selectedPacket.type === 'trip') {
        fitBoundsTo(points.slice(selectedPacket.startIndex, selectedPacket.endIndex + 1));
      } else if (selectedPacket.type === 'stop') {
        map.easeTo({ center: [selectedPacket.lng, selectedPacket.lat], zoom: 16, animate: !prefs.reduce });
      }
    } else if (points.length > 0) {
      fitBoundsTo(points);
    }
  }, [
    mapReady,
    points,
    packets,
    selectedPacket,
    landmarks,
    geofences,
    icons,
    showRouteLine,
    showStopsOnMap,
    showLandmarksOnMap,
    prefs.reduce,
    fitBoundsTo,
    formatTime,
  ]);

  // Isolated effect for checkbox-selected Alerts (never resets route zoom/pins)
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;

    for (const m of alertMarkersRef.current) m.remove();
    alertMarkersRef.current = [];
    if (!showAlertsOnMap) return;

    for (const ev of events) {
      if (!alertSelection[ev.id]) continue;
      const isHighlighted = selectedAlertId === ev.id;
      const icon = getResolvedIcon(icons, alertIconIdFor(ev.type));
      const btn = buildHighlightedAlertPin(
        icon,
        `${ev.label} · ${formatTime(ev.timestamp)}`,
        prefs.reduce,
        isHighlighted
      );
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (selectedAlertId === ev.id) {
          setAlertCalloutOpen((prev) => !prev);
        } else {
          setSelectedAlertId(ev.id);
          setAlertCalloutOpen(true);
          setPlaying(false);
          setPlayIndex(ev.pointIndex);
        }
      });
      alertMarkersRef.current.push(
        new maplibregl.Marker({ element: btn, anchor: 'center' })
          .setLngLat([ev.lng, ev.lat])
          .addTo(map)
      );
    }
  }, [
    mapReady,
    showAlertsOnMap,
    events,
    alertSelection,
    selectedAlertId,
    icons,
    prefs.reduce,
    formatTime,
  ]);

  // Playback Timer
  useEffect(() => {
    if (!playing || points.length < 2) return;
    const ms = Math.max(80, Math.round(600 / playRate));
    const timer = setInterval(() => {
      setPlayIndex((prev) => {
        const upper = selectedPacket?.type === 'trip' ? selectedPacket.endIndex : points.length - 1;
        if (prev + 1 > upper) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, ms);
    return () => clearInterval(timer);
  }, [playing, points.length, playRate, selectedPacket]);

  // Live Vehicle Marker on Playback Index
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;
    if (!points.length) {
      vehicleMarkerRef.current?.remove();
      vehicleMarkerRef.current = null;
      return;
    }
    const idx = Math.max(0, Math.min(playIndex, points.length - 1));
    const pt = points[idx];
    const resolved = getResolvedIcon(icons, activeVehicle?.iconId);

    if (!vehicleMarkerRef.current) {
      const el = document.createElement('div');
      el.style.cssText = 'width:34px;height:34px;pointer-events:none;';
      el.innerHTML = `<img src="${resolved.imageUrl || '/images/icons/truck.png'}" width="30" height="30" style="width:30px;height:30px;object-fit:contain;transition:transform 0.2s linear;filter:drop-shadow(0 2px 6px rgba(15,23,42,0.5));transform:rotate(${Math.round(pt.heading || 0)}deg);" alt="" />`;
      vehicleMarkerRef.current = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([pt.lng, pt.lat])
        .addTo(map);
    } else {
      vehicleMarkerRef.current.setLngLat([pt.lng, pt.lat]);
      const img = vehicleMarkerRef.current.getElement().querySelector('img');
      if (img) {
        img.src = resolved.imageUrl || '/images/icons/truck.png';
        img.style.transform = `rotate(${Math.round(pt.heading || 0)}deg)`;
      }
    }

    if (followPlayback && playing) {
      map.easeTo({ center: [pt.lng, pt.lat], duration: prefs.reduce ? 0 : 250 });
    }
  }, [mapReady, points, playIndex, activeVehicle?.iconId, icons, followPlayback, playing, prefs.reduce]);

  const currentPoint = points[Math.min(playIndex, Math.max(0, points.length - 1))];
  const playbackProgressPct =
    points.length > 1 ? Math.round((playIndex / (points.length - 1)) * 100) : 0;

  const handleSelectPacket = useCallback(
    (pk: HistoryPacket) => {
      setPlaying(false);
      if (selectedPacketId === pk.id) {
        setSelectedPacketId(null);
        return;
      }
      setSelectedPacketId(pk.id);
      setPlayIndex(pk.startIndex);
    },
    [selectedPacketId]
  );

  const handlePlayTripPacket = useCallback(
    (pk: TripPacket, e: React.MouseEvent) => {
      e.stopPropagation();
      const isPlayingThisTrip = playing && selectedPacketId === pk.id;
      if (isPlayingThisTrip) {
        setPlaying(false);
        return;
      }
      setSelectedPacketId(pk.id);
      if (selectedPacketId !== pk.id || playIndex < pk.startIndex || playIndex >= pk.endIndex) {
        setPlayIndex(pk.startIndex);
      }
      setFollowPlayback(true);
      setPlaying(true);
    },
    [playing, selectedPacketId, playIndex]
  );

  const tripColumns: ColumnDef<HistoryPacket, unknown>[] = useMemo(
    () => [
      {
        id: 'packet',
        header: 'Packet',
        accessorFn: (pk) =>
          pk.type === 'trip'
            ? `Trip #${pk.tripNumber} ${pk.startPlace || ''} ${pk.endPlace || ''}`
            : pk.type === 'stop'
            ? `Stop #${pk.stopNumber} ${pk.placeName || ''}`
            : 'Offline gap',
        cell: ({ row }) => {
          const pk = row.original;
          if (pk.type === 'trip') {
            return (
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 text-[11px] font-bold">
                    <Navigation size={10} /> Trip #{pk.tripNumber}
                  </span>
                  <span className="text-xs font-bold text-ink">{formatDist(pk.distanceKm)}</span>
                </div>
                <div className="text-[11px] text-subtle truncate max-w-[160px]">
                  {pk.startPlace || pk.endPlace
                    ? `${pk.startPlace || 'Start'} → ${pk.endPlace || 'End'}`
                    : `${formatSpeed(pk.avgSpeedKmh)} avg · ${formatSpeed(pk.maxSpeedKmh)} max`}
                </div>
              </div>
            );
          }
          if (pk.type === 'stop') {
            const lookup = resolvedAddresses[pk.id];
            return (
              <div className="space-y-0.5">
                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 text-[11px] font-bold">
                  Stop #{pk.stopNumber}
                </span>
                <div className="flex items-center gap-1.5 text-[11px] text-subtle">
                  <span className="truncate max-w-[125px]">
                    {lookup || pk.placeName || `${pk.lat.toFixed(4)}, ${pk.lng.toFixed(4)}`}
                  </span>
                  {!lookup && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        lookupStreetAddress(pk.id, pk.lat, pk.lng);
                      }}
                      className="text-primary font-semibold shrink-0 hover:underline cursor-pointer"
                    >
                      Lookup
                    </button>
                  )}
                </div>
              </div>
            );
          }
          return (
            <span className="text-[11px] font-semibold text-subtle">
              Offline gap ({formatDist(pk.distanceKm)})
            </span>
          );
        },
      },
      {
        id: 'duration',
        header: 'Time',
        accessorFn: (pk) => pk.durationSec,
        cell: ({ row }) => {
          const pk = row.original;
          return (
            <div className="text-[11px]">
              <div className="font-bold text-ink">{formatDuration(pk.durationSec)}</div>
              <div className="text-subtle whitespace-nowrap">
                {formatTime(pk.startTime)}–{formatTime(pk.endTime)}
              </div>
            </div>
          );
        },
      },
      {
        id: 'action',
        header: '',
        enableSorting: false,
        cell: ({ row }) => {
          const pk = row.original;
          if (pk.type !== 'trip') return null;
          const isPlayingTrip = playing && selectedPacketId === pk.id;
          return (
            <button
              type="button"
              disabled={pk.pointCount < 2}
              onClick={(e) => handlePlayTripPacket(pk, e)}
              title={isPlayingTrip ? 'Pause trip' : `Play Trip #${pk.tripNumber}`}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer disabled:opacity-40 ${
                isPlayingTrip
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface border border-line text-ink hover:border-primary'
              }`}
            >
              {isPlayingTrip ? <Pause size={11} /> : <Play size={11} />}
              <span>{isPlayingTrip ? 'Pause' : 'Play'}</span>
            </button>
          );
        },
      },
    ],
    [
      formatDist,
      formatSpeed,
      formatTime,
      playing,
      selectedPacketId,
      resolvedAddresses,
      lookupStreetAddress,
      handlePlayTripPacket,
    ]
  );

  const alertColumns: ColumnDef<HistoryEvent, unknown>[] = useMemo(
    () => [
      {
        id: 'alert',
        header: 'Alert',
        accessorFn: (ev) => `${ev.label} ${ev.details}`,
        cell: ({ row }) => {
          const ev = row.original;
          const icon = getResolvedIcon(icons, alertIconIdFor(ev.type));
          return (
            <div className="flex items-center gap-2">
              <span
                className="size-8 rounded-lg border border-line flex items-center justify-center shrink-0 p-1"
                style={{ backgroundColor: `${icon.color}16`, color: icon.color }}
              >
                <ManagedIconGlyph icon={icon} size={18} />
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
          <div className="text-[11px]">
            <div className="font-semibold text-ink whitespace-nowrap">
              {formatTime(row.original.timestamp)}
            </div>
            <div className="font-mono text-subtle">
              {row.original.lat.toFixed(4)}, {row.original.lng.toFixed(4)}
            </div>
          </div>
        ),
      },
    ],
    [icons, formatTime]
  );

  const logColumns: ColumnDef<TelemetryPoint, unknown>[] = useMemo(
    () => [
      {
        id: 'time',
        header: 'Time',
        accessorFn: (p) => p.recordedAt,
        cell: ({ row }) => (
          <span className="text-xs font-mono whitespace-nowrap">{formatTime(row.original.recordedAt)}</span>
        ),
      },
      {
        id: 'speed',
        header: 'Speed',
        accessorFn: (p) => p.speedKmh,
        cell: ({ row }) => (
          <span className="text-xs font-semibold">{formatSpeed(Math.round(row.original.speedKmh))}</span>
        ),
      },
      {
        id: 'coords',
        header: 'Coords',
        accessorFn: (p) => `${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}`,
        cell: ({ row }) => (
          <span className="text-[11px] font-mono text-subtle">
            {row.original.lat.toFixed(5)}, {row.original.lng.toFixed(5)}
          </span>
        ),
      },
      {
        id: 'battery',
        header: 'Bat',
        accessorFn: (p) => p.batteryPct,
        cell: ({ row }) => <span className="text-xs">{row.original.batteryPct}%</span>,
      },
    ],
    [formatTime, formatSpeed]
  );

  if (!vehicles.length) {
    return (
      <div className="bg-surface border border-line rounded-2xl p-8 text-center text-sm text-subtle">
        No trackers registered in this workspace.
      </div>
    );
  }

  return (
    <section className="space-y-4">
      {/* Top Tracker + Date/Time Control Bar */}
      <div className="bg-surface border border-line rounded-2xl px-4 py-3 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {activeVehicle && (
            <div className="flex items-center gap-2.5 pr-3 border-e border-line">
              <div className="size-9 rounded-xl bg-muted/40 border border-line flex items-center justify-center p-1">
                <ManagedIconGlyph icon={getResolvedIcon(icons, activeVehicle.iconId)} size={22} />
              </div>
              <div>
                <div className="text-sm font-bold text-ink leading-tight">
                  {activeVehicle.registrationNumber}
                </div>
                <div className="text-[11px] text-subtle">{activeVehicle.vehicleLabel}</div>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-line bg-canvas hover:border-primary text-xs font-semibold text-ink cursor-pointer"
          >
            <HistoryIcon size={13} className="text-primary" />
            Switch
          </button>

          <div className="inline-flex items-center gap-1 bg-canvas border border-line rounded-xl p-1">
            {(
              [
                ['today', 'Today'],
                ['yesterday', 'Yesterday'],
                ['7d', '7 Days'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => applyPreset(id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  preset === id ? 'bg-primary text-on-primary' : 'text-subtle hover:text-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="flex items-center gap-1.5 text-subtle font-semibold">
            <Calendar size={13} />
            <input
              type="datetime-local"
              aria-label="From date and time"
              value={fromLocal}
              onChange={(e) => {
                setPreset('custom');
                setFromLocal(e.target.value);
              }}
              className="px-2.5 py-1.5 rounded-xl border border-line bg-canvas text-ink font-normal"
            />
          </label>
          <span className="text-subtle">→</span>
          <input
            type="datetime-local"
            aria-label="To date and time"
            value={toLocal}
            onChange={(e) => {
              setPreset('custom');
              setToLocal(e.target.value);
            }}
            className="px-2.5 py-1.5 rounded-xl border border-line bg-canvas text-ink font-normal"
          />

          <label className="flex items-center gap-1.5 text-subtle font-semibold">
            <Clock size={13} />
            <select
              aria-label="Minimum stop duration"
              value={minStopSec}
              onChange={(e) => setMinStopSec(Number(e.target.value))}
              className="px-2.5 py-1.5 rounded-xl border border-line bg-canvas text-ink font-semibold"
            >
              <option value={60}>Min stop 1m</option>
              <option value={120}>Min stop 2m</option>
              <option value={300}>Min stop 5m</option>
              <option value={600}>Min stop 10m</option>
            </select>
          </label>

          <button
            type="button"
            disabled={loading}
            onClick={fetchHistory}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:brightness-95 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            {loading ? 'Loading' : 'Load'}
          </button>
        </div>
      </div>

      {/* Main Split View: Left Panel + Right Map Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-[440px_1fr] gap-4 items-stretch">
        {/* Left Multi-Tab Inspection Panel */}
        <div className="bg-surface border border-line rounded-2xl flex flex-col overflow-hidden h-[calc(100dvh-210px)] min-h-[520px] shadow-xs">
          <nav
            aria-label="History sections"
            className="grid grid-cols-5 gap-1 p-1.5 border-b border-line bg-canvas shrink-0"
          >
            {(
              [
                ['info', 'Info', Info, null],
                ['trips', 'Trips', Route, packets.filter((p) => p.type === 'trip').length],
                ['events', 'Alerts', ShieldAlert, events.length],
                ['charts', 'Charts', TrendingUp, null],
                ['logs', 'Logs', List, null],
              ] as const
            ).map(([id, label, Icon, badge]) => (
              <button
                key={id}
                type="button"
                onClick={() => setLeftTab(id)}
                className={`flex items-center justify-center gap-1 px-2 py-2 rounded-xl text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  leftTab === id
                    ? 'bg-primary text-on-primary shadow-xs'
                    : 'text-subtle hover:text-ink hover:bg-muted/50'
                }`}
              >
                <Icon size={13} />
                <span>{label}</span>
                {badge !== null && badge > 0 && (
                  <span className="opacity-80 font-mono">({badge})</span>
                )}
              </button>
            ))}
          </nav>

          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {leftTab === 'info' && (
              <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
                {!summary || summary.pointCount === 0 ? (
                  <p className="text-xs text-subtle py-8 text-center">
                    No recorded GPS positions for the selected date &amp; time window.
                  </p>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2.5">
                      {[
                        ['Total Distance', formatDist(summary.totalDistanceKm)],
                        ['Drive Time', formatDuration(summary.driveDurationSec)],
                        ['Stop Time', formatDuration(summary.stopDurationSec)],
                        ['Trips / Stops', `${summary.tripCount} / ${summary.stopCount}`],
                        ['Top Speed', formatSpeed(summary.maxSpeedKmh)],
                        ['Avg Speed', formatSpeed(summary.avgMovingSpeedKmh)],
                        ['GPS Points', String(summary.pointCount)],
                        [
                          'Battery',
                          summary.batteryStart !== undefined && summary.batteryEnd !== undefined
                            ? `${summary.batteryStart}% → ${summary.batteryEnd}%`
                            : '—',
                        ],
                      ].map(([k, v]) => (
                        <div key={k} className="rounded-xl border border-line bg-canvas p-3">
                          <div className="text-[11px] text-subtle font-medium">{k}</div>
                          <div className="text-base font-bold text-ink mt-0.5">{v}</div>
                        </div>
                      ))}
                    </div>

                    {summary.startTime && summary.endTime && (
                      <div className="rounded-xl border border-line bg-canvas p-3 space-y-1.5 text-xs">
                        <div className="flex justify-between">
                          <span className="text-subtle">Window start fix</span>
                          <span className="font-semibold text-ink">{formatDateTime(summary.startTime)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-subtle">Window end fix</span>
                          <span className="font-semibold text-ink">{formatDateTime(summary.endTime)}</span>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {leftTab === 'trips' && (
              <div className="flex-1 min-h-0 flex flex-col [&_.portal-table]:!h-full [&_.portal-table]:!min-h-0 [&_.portal-table]:!border-0 [&_.portal-table]:!rounded-none [&_.portal-table]:!shadow-none">
                <DataTable<HistoryPacket>
                  title="Trips & Stops"
                  preferenceKey="gy.history.trips"
                  data={visiblePackets}
                  columns={tripColumns}
                  getRowId={(pk) => pk.id}
                  features={['search', 'export', 'pagination', 'sort']}
                  initialPageSize={25}
                  compact
                  activeRowId={selectedPacketId}
                  onRowClick={handleSelectPacket}
                  searchPlaceholder="Search trip, stop or place..."
                  emptyText="No trip or stop packets in this time range."
                  topActions={
                    selectedPacketId ? (
                      <button
                        type="button"
                        onClick={() => {
                          setPlaying(false);
                          setSelectedPacketId(null);
                        }}
                        className="table-tool text-primary"
                      >
                        Full route
                      </button>
                    ) : null
                  }
                  filters={
                    <div className="inline-flex items-center gap-1 bg-canvas border border-line rounded-lg p-0.5">
                      {(
                        [
                          ['all', 'All'],
                          ['trip', 'Trips'],
                          ['stop', 'Stops'],
                        ] as const
                      ).map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setPacketFilter(id)}
                          className={`px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                            packetFilter === id
                              ? 'bg-primary text-on-primary'
                              : 'text-subtle hover:text-ink'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  }
                  exportRow={(pk) => ({
                    Type: pk.type,
                    Label:
                      pk.type === 'trip'
                        ? `Trip #${pk.tripNumber}`
                        : pk.type === 'stop'
                        ? `Stop #${pk.stopNumber}`
                        : 'Gap',
                    Start: pk.startTime,
                    End: pk.endTime,
                    DurationSec: pk.durationSec,
                    DistanceKm: pk.type === 'trip' ? pk.distanceKm : pk.type === 'gap' ? pk.distanceKm : 0,
                  })}
                />
              </div>
            )}

            {leftTab === 'events' && (
              <div className="flex-1 min-h-0 flex flex-col [&_.portal-table]:!h-full [&_.portal-table]:!min-h-0 [&_.portal-table]:!border-0 [&_.portal-table]:!rounded-none [&_.portal-table]:!shadow-none">
                <DataTable<HistoryEvent>
                  title="Alerts & Events"
                  preferenceKey="gy.history.alerts"
                  data={events}
                  columns={alertColumns}
                  getRowId={(ev) => ev.id}
                  features={['search', 'export', 'pagination', 'sort', 'selection']}
                  initialPageSize={25}
                  compact
                  selectable
                  rowSelection={alertSelection}
                  onRowSelectionChange={(next) => {
                    setAlertSelection(next);
                    if (selectedAlertId && !next[selectedAlertId]) {
                      setAlertCalloutOpen(false);
                    }
                  }}
                  activeRowId={selectedAlertId}
                  onRowClick={(ev) => {
                    setPlaying(false);
                    setSelectedAlertId(ev.id);
                    setPlayIndex(ev.pointIndex);
                    if (alertSelection[ev.id]) {
                      setAlertCalloutOpen(true);
                    }
                    mapRef.current?.easeTo({
                      center: [ev.lng, ev.lat],
                      zoom: Math.max(mapRef.current?.getZoom() ?? 14, 15),
                      animate: !prefs.reduce,
                    });
                  }}
                  searchPlaceholder="Search alert or detail..."
                  emptyText="No geofence, overspeed, or device alerts in this period."
                  topActions={
                    events.length > 0 ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const next: RowSelectionState = {};
                            for (const ev of events) next[ev.id] = true;
                            setAlertSelection(next);
                          }}
                          className="table-tool"
                        >
                          Select all
                        </button>
                        <button
                          type="button"
                          disabled={Object.keys(alertSelection).every((k) => !alertSelection[k])}
                          onClick={() => {
                            setAlertSelection({});
                            setAlertCalloutOpen(false);
                          }}
                          className="table-tool"
                        >
                          Deselect all
                        </button>
                      </div>
                    ) : null
                  }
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

            {leftTab === 'charts' && (
              <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
                {(['Speed', 'Accuracy', 'Battery'] as const).map((metric) => (
                  <div key={metric} className="rounded-xl border border-line bg-canvas p-3 space-y-1">
                    <div className="text-xs font-bold text-ink">
                      {metric === 'Accuracy' ? 'GPS accuracy' : metric}
                    </div>
                    <Trend
                      metric={metric}
                      points={points}
                      hasTracker={Boolean(selectedId)}
                      unit={
                        metric === 'Speed'
                          ? prefs.unit === 'mph'
                            ? 'mph'
                            : 'km/h'
                          : metric === 'Battery'
                          ? '%'
                          : 'm'
                      }
                    />
                  </div>
                ))}
              </div>
            )}

            {leftTab === 'logs' && (
              <div className="flex-1 min-h-0 flex flex-col [&_.portal-table]:!h-full [&_.portal-table]:!min-h-0 [&_.portal-table]:!border-0 [&_.portal-table]:!rounded-none [&_.portal-table]:!shadow-none">
                <DataTable<TelemetryPoint>
                  title="GPS Waypoints"
                  preferenceKey="gy.history.logs"
                  data={points}
                  columns={logColumns}
                  features={['search', 'export', 'pagination', 'sort']}
                  initialPageSize={25}
                  compact
                  onRowClick={(pt) => {
                    const idx = points.indexOf(pt);
                    if (idx >= 0) {
                      setPlaying(false);
                      setPlayIndex(idx);
                      mapRef.current?.easeTo({ center: [pt.lng, pt.lat], zoom: 16 });
                    }
                  }}
                  exportRow={(p) => ({
                    Timestamp: p.recordedAt,
                    Lat: p.lat,
                    Lng: p.lng,
                    Speed: p.speedKmh,
                    Heading: p.heading,
                    Battery: p.batteryPct,
                    AccuracyM: p.accuracyM,
                  })}
                />
              </div>
            )}
          </div>
        </div>

        {/* Right Full-Height Map & Playback Stage */}
        <div className="bg-surface border border-line rounded-2xl p-3.5 flex flex-col gap-3 h-[calc(100dvh-210px)] min-h-[520px] shadow-xs">
          <div className="relative flex-1 min-h-0 rounded-xl overflow-hidden border border-line">
            <div ref={mapContainerRef} className="w-full h-full" />

            {/* Custom Anchored Callout when user clicks a visible Alert Icon on Map */}
            {showAlertsOnMap && selectedAlert && Boolean(alertSelection[selectedAlert.id]) && (
              <MapAlertCallout
                map={mapRef.current}
                ready={mapReady}
                alert={selectedAlert}
                icon={getResolvedIcon(icons, alertIconIdFor(selectedAlert.type))}
                open={alertCalloutOpen}
                formattedTime={formatDateTime(selectedAlert.timestamp)}
                onClose={() => setAlertCalloutOpen(false)}
              />
            )}

            {/* Clean Icon-Only Map Options Button & Popover (Alerts, Stops, Places, Route, Style) */}
            <div className="absolute top-3 left-3 z-20 flex flex-col items-start gap-2">
              <button
                type="button"
                title="Map options (layers, alerts & style)"
                aria-label="Map options"
                aria-expanded={mapMenuOpen}
                onClick={() => setMapMenuOpen((v) => !v)}
                className="inline-flex items-center justify-center size-9 rounded-xl bg-surface/95 border border-line text-ink shadow-md backdrop-blur-xs hover:border-primary cursor-pointer"
              >
                <SlidersHorizontal size={16} className="text-primary" />
              </button>

              {mapMenuOpen && (
                <div className="w-60 rounded-2xl bg-surface/95 border border-line p-3 shadow-xl backdrop-blur-xs space-y-2.5 text-xs">
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowRouteLine((v) => !v)}
                      className={`px-2 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                        showRouteLine
                          ? 'bg-primary text-on-primary border-primary'
                          : 'bg-canvas text-ink border-line'
                      }`}
                    >
                      Route: {showRouteLine ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowStopsOnMap((v) => !v)}
                      className={`px-2 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                        showStopsOnMap
                          ? 'bg-primary text-on-primary border-primary'
                          : 'bg-canvas text-ink border-line'
                      }`}
                    >
                      Stops: {showStopsOnMap ? 'ON' : 'OFF'}
                    </button>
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

            {/* Top-center focused trip/alert chip & quick fit/follow pills */}
            <div className="absolute top-3 left-14 z-10 flex flex-wrap items-center gap-1.5 text-xs">
              {selectedPacket?.type === 'trip' && (
                <span className="px-2.5 py-1.5 rounded-xl bg-surface/95 border border-primary/40 text-primary font-bold shadow-sm backdrop-blur-xs">
                  Trip #{(selectedPacket as TripPacket).tripNumber}
                </span>
              )}
              <button
                type="button"
                disabled={!points.length}
                onClick={() => fitBoundsTo(points)}
                title="Fit full route"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-surface/95 border border-line font-semibold text-ink shadow-sm hover:border-primary cursor-pointer disabled:opacity-40"
              >
                <Compass size={13} /> Fit route
              </button>
              <button
                type="button"
                aria-pressed={followPlayback}
                onClick={() => setFollowPlayback((f) => !f)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border font-semibold shadow-sm cursor-pointer ${
                  followPlayback
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface/95 text-ink border-line'
                }`}
              >
                <LocateFixed size={13} /> Follow
              </button>
            </div>

            {!loading && points.length === 0 && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
                <div className="rounded-xl bg-surface/95 border border-line px-4 py-2.5 text-xs font-semibold text-ink shadow-md">
                  No GPS history recorded for this window
                </div>
              </div>
            )}
          </div>

          {/* Sleek Bottom Playback Controller */}
          <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-xs">
            <button
              type="button"
              disabled={points.length < 2}
              onClick={() => {
                setPlaying(false);
                setPlayIndex((i) => Math.max(0, i - 1));
              }}
              title="Previous point"
              className="p-1.5 rounded-lg border border-line bg-surface hover:border-primary cursor-pointer disabled:opacity-40"
            >
              <ChevronLeft size={14} />
            </button>

            <button
              type="button"
              disabled={points.length < 2}
              onClick={() => {
                const startIdx = selectedPacket?.type === 'trip' ? selectedPacket.startIndex : 0;
                const endIdx =
                  selectedPacket?.type === 'trip' ? selectedPacket.endIndex : points.length - 1;
                if (playIndex >= endIdx) setPlayIndex(startIdx);
                setPlaying((p) => !p);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-primary text-on-primary font-semibold cursor-pointer disabled:opacity-40"
            >
              {playing ? <Pause size={13} /> : <Play size={13} />}
              {playing ? 'Pause' : 'Play'}
            </button>

            <button
              type="button"
              disabled={points.length < 2}
              onClick={() => {
                setPlaying(false);
                setPlayIndex((i) => Math.min(Math.max(0, points.length - 1), i + 1));
              }}
              title="Next point"
              className="p-1.5 rounded-lg border border-line bg-surface hover:border-primary cursor-pointer disabled:opacity-40"
            >
              <ChevronRight size={14} />
            </button>

            <select
              aria-label="Playback speed"
              value={playRate}
              onChange={(e) => setPlayRate(Number(e.target.value) as 1 | 2 | 5 | 10)}
              className="px-2 py-1 rounded-lg border border-line bg-surface font-semibold"
            >
              <option value={1}>1x</option>
              <option value={2}>2x</option>
              <option value={5}>5x</option>
              <option value={10}>10x</option>
            </select>

            <input
              type="range"
              aria-label="History playback timeline"
              min={0}
              max={Math.max(0, points.length - 1)}
              value={Math.min(playIndex, Math.max(0, points.length - 1))}
              disabled={points.length < 2}
              style={{ '--progress': `${playbackProgressPct}%` } as React.CSSProperties}
              onChange={(e) => {
                setPlaying(false);
                setPlayIndex(Number(e.target.value));
              }}
              className="gy-scrubber flex-1 min-w-[140px]"
            />

            {currentPoint && (
              <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-ink shrink-0">
                <span>{formatTime(currentPoint.recordedAt)}</span>
                <span className="inline-flex items-center gap-1 text-primary font-bold">
                  <Gauge size={12} /> {formatSpeed(Math.round(currentPoint.speedKmh))}
                </span>
                <span className="text-subtle">Bat {currentPoint.batteryPct}%</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tracker Switcher Modal using CommonTrackersTable */}
      {pickerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-surface border border-line rounded-2xl w-full max-w-3xl p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-ink">Switch History Tracker</h3>
                <p className="text-xs text-subtle">Select any tracker row to inspect its history</p>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="p-1 rounded-lg text-subtle hover:text-ink cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="max-h-[55vh] flex flex-col overflow-hidden [&_.portal-table]:!h-[48vh] [&_.portal-table]:!min-h-[300px]">
              <CommonTrackersTable
                title="Trackers"
                preferenceKey="gy.history.switcher"
                vehicles={vehicles}
                columns={['vehicle', 'fleet', 'status']}
                features={['search', 'pagination', 'sort']}
                initialPageSize={10}
                activeRowId={selectedId}
                onRowClick={(v) => {
                  setSelectedId(v.vehicleId);
                  setPickerOpen(false);
                }}
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
