'use client';

import React, { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import type {
  TelemetryPoint,
  VehicleLiveState,
  WebSocketLiveEvent,
} from '../../../shared/types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
const WS_URL = API_BASE.replace(/^http/, 'ws') + '/ws/live?fleetId=all';

export default function LiveFleetMap() {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<Map<string, maplibregl.Marker>>(new Map());

  const [vehicles, setVehicles] = useState<VehicleLiveState[]>([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const [routePoints, setRoutePoints] = useState<TelemetryPoint[]>([]);
  const [wsConnected, setWsConnected] = useState(false);

  // OpenStreetMap raster basemap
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
            attribution: '© OpenStreetMap contributors',
          },
        },
        layers: [{ id: 'osm-tiles', type: 'raster', source: 'osm' }],
      },
      center: [77.85, 27.32],
      zoom: 9,
    });

    map.on('load', () => {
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
          'line-color': '#f97316',
          'line-width': 4,
          'line-opacity': 0.9,
        },
      });
    });

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    fetch(`${API_BASE}/v1/vehicles/live`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.vehicles)) {
          setVehicles(data.vehicles);
          if (!selectedVehicleId && data.vehicles.length > 0) {
            setSelectedVehicleId(data.vehicles[0].vehicleId);
          }
        }
      })
      .catch(() => {});

    const ws = new WebSocket(WS_URL);
    ws.onopen = () => setWsConnected(true);
    ws.onclose = () => setWsConnected(false);
    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data) as WebSocketLiveEvent;
        if (msg.type === 'vehicle_update' && msg.vehicle) {
          const updated = msg.vehicle;
          setVehicles((prev) => {
            const exists = prev.some((v) => v.vehicleId === updated.vehicleId);
            if (!exists) return [...prev, updated];
            return prev.map((v) => (v.vehicleId === updated.vehicleId ? updated : v));
          });
        }
      } catch {
        // Ignore malformed WS frames
      }
    };

    return () => ws.close();
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    vehicles.forEach((v) => {
      let marker = markersRef.current.get(v.vehicleId);
      if (!marker) {
        const el = document.createElement('div');
        el.className =
          'w-5 h-5 rounded-full border-2 border-white shadow-lg cursor-pointer transition-transform';
        el.style.backgroundColor = v.status === 'moving' ? '#f97316' : '#0ea5e9';
        el.title = `${v.registrationNumber} (${v.speedKmh} km/h)`;
        el.addEventListener('click', () => setSelectedVehicleId(v.vehicleId));

        marker = new maplibregl.Marker({ element: el })
          .setLngLat([v.lng, v.lat])
          .addTo(map);
        markersRef.current.set(v.vehicleId, marker);
      } else {
        marker.setLngLat([v.lng, v.lat]);
        const el = marker.getElement();
        el.style.backgroundColor = v.status === 'moving' ? '#f97316' : '#0ea5e9';
      }
    });
  }, [vehicles]);

  useEffect(() => {
    if (!selectedVehicleId) return;
    fetch(`${API_BASE}/v1/vehicles/${selectedVehicleId}/route`)
      .then((res) => res.json())
      .then((data) => {
        const pts: TelemetryPoint[] = Array.isArray(data.points) ? data.points : [];
        setRoutePoints(pts);
        const map = mapRef.current;
        const source = map?.getSource('active-route') as maplibregl.GeoJSONSource | undefined;
        if (source) {
          source.setData({
            type: 'Feature',
            properties: {},
            geometry: {
              type: 'LineString',
              coordinates: pts.map((p) => [p.lng, p.lat]),
            },
          });
        }
      })
      .catch(() => {});
  }, [selectedVehicleId, vehicles]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <aside className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-sm font-bold text-white">Vehicles</h2>
            <p className="text-xs text-slate-400">Live location feed</p>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full text-xs font-mono ${
              wsConnected
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
            }`}
          >
            {wsConnected ? 'CONNECTED' : 'OFFLINE'}
          </span>
        </div>

        <div className="space-y-2">
          {vehicles.map((v) => {
            const selected = v.vehicleId === selectedVehicleId;
            return (
              <button
                key={v.vehicleId}
                type="button"
                onClick={() => {
                  setSelectedVehicleId(v.vehicleId);
                  mapRef.current?.flyTo({ center: [v.lng, v.lat], zoom: 12 });
                }}
                className={`w-full text-left p-3 rounded-lg border transition cursor-pointer ${
                  selected
                    ? 'bg-orange-500/10 border-orange-500/50'
                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-white">{v.registrationNumber}</span>
                  <span className="text-xs font-mono text-orange-400">{v.speedKmh} km/h</span>
                </div>
                <div className="text-xs text-slate-400 mt-1">
                  {v.vehicleLabel} • {v.driverName}
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500 mt-2 font-mono">
                  <span>Battery: {v.batteryPct}%</span>
                  <span>{v.status.toUpperCase()}</span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="pt-2 border-t border-slate-800 text-xs text-slate-400">
          Route points recorded for selected vehicle:{' '}
          <strong className="text-slate-200">{routePoints.length}</strong>
        </div>
      </aside>

      {/* Right MapLibre Canvas */}
      <div className="lg:col-span-8 rounded-xl overflow-hidden border border-slate-800 bg-slate-900 min-h-[480px] relative">
        <div ref={mapContainerRef} className="w-full h-[520px]" />
      </div>
    </div>
  );
}
