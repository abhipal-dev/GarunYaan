'use client';
import { useState } from 'react';
import { ChevronLeft, ChevronRight, MapPin, UserRound, Search } from 'lucide-react';
import type { VehicleLiveState } from '@shared/types';
import { TruckArt } from './TruckArt';
import { useFleetPage } from './FleetPager';

export type FleetView = 'dashboard' | 'vehicles' | 'map';
const colors = ['#ff6514', '#c6ccd2', '#2073ce', '#167762', '#efae14', '#6955b9'];
type Props = {
  view: FleetView;
  vehicles: VehicleLiveState[];
  current?: VehicleLiveState;
  status: (vehicle: VehicleLiveState) => string;
  speed: (kmh: number) => string;
  pick: (id: string) => void;
  openMap: () => void;
  openDashboard: () => void;
};
export function VehicleShowcase({
  view,
  vehicles,
  current,
  status,
  speed,
  pick,
  openMap,
  openDashboard,
}: Props) {
  const [search, setSearch] = useState('');
  const results = vehicles.filter((v) =>
    [v.registrationNumber, v.vehicleLabel, v.driverName]
      .join(' ')
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );
  const pager = useFleetPage(results, 'Vehicle gallery', 8);
  const index = vehicles.findIndex((v) => v.vehicleId === current?.vehicleId);
  const palette = new Map(vehicles.map((v, i) => [v.vehicleId, colors[i % colors.length]]));
  const color = (v: VehicleLiveState) => palette.get(v.vehicleId);
  if (view === 'map') return null;
  if (view === 'vehicles')
    return (
      <section className="vehicle-gallery">
        <div className="gallery-heading">
          <h2>
            Vehicle list <small>({results.length})</small>
          </h2>
          <label className="workspace-search">
            <Search size={16} />
            <input
              placeholder="Search vehicles or drivers"
              aria-label="Search vehicle cards"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                pager.reset();
              }}
            />
          </label>
        </div>
        <div className="vehicle-cards">
          {pager.rows.map((v) => (
            <button
              key={v.vehicleId}
              aria-pressed={v.vehicleId === current?.vehicleId}
              onClick={() => {
                pick(v.vehicleId);
                openDashboard();
                setSearch('');
              }}
            >
              <div className="vehicle-line">
                <b>{v.registrationNumber}</b>
                <span className="vehicle-state" data-state={status(v)}>
                  {status(v)}
                </span>
              </div>
              <small>{v.vehicleLabel}</small>
              <TruckArt color={color(v)} />
              <div className="vehicle-driver">
                <UserRound size={16} />
                {v.driverName || 'Unassigned'}
              </div>
              <div className="vehicle-line">
                <span>{v.onDuty && v.hasSpeed !== false ? speed(v.speedKmh) : 'No speed fix'}</span>
                <span>{v.onDuty ? v.batteryPct + '% battery' : 'Awaiting GPS'}</span>
              </div>
            </button>
          ))}
        </div>
        {!results.length && (
          <p className="subtle py-8">No matching vehicles. Check the status filter or search.</p>
        )}
        {pager.controls}
      </section>
    );
  if (!current)
    return (
      <div className="panel text-sm">
        No vehicle available for this selection.{' '}
        <button className="ink" onClick={openMap}>
          Open map
        </button>
      </div>
    );
  const v = current;
  const move = (delta: number) =>
    pick(vehicles[(index + delta + vehicles.length) % vehicles.length].vehicleId);
  return (
    <section className="vehicle-stage">
      <div className="vehicle-studio">
        <div className="vehicle-line">
          <div>
            <h2>{v.registrationNumber}</h2>
            <small>{v.vehicleLabel}</small>
          </div>
          <span className="vehicle-state" data-state={status(v)}>
            {status(v)}
          </span>
        </div>
        <TruckArt color={color(v)} />
        <div className="vehicle-line">
          <button className="studio-map" onClick={openMap}>
            <MapPin size={15} />
            Live map
          </button>
          <div className="studio-stepper">
            <button
              aria-label="Previous vehicle"
              disabled={vehicles.length < 2}
              onClick={() => move(-1)}
            >
              <ChevronLeft size={17} />
            </button>
            {index + 1} / {vehicles.length}
            <button aria-label="Next vehicle" disabled={vehicles.length < 2} onClick={() => move(1)}>
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </div>
      <div className="vehicle-info">
        <article>
          <h2>Vehicle information</h2>
          <div className="vehicle-driver">
            <UserRound size={18} />
            <div>
              <small>Driver</small>
              <b>{v.driverName || 'Unassigned'}</b>
            </div>
          </div>
          <dl>
            <div>
              <dt>Tracker ID</dt>
              <dd>{v.vehicleId}</dd>
            </div>
            <div>
              <dt>Last speed</dt>
              <dd>{v.onDuty && v.hasSpeed !== false ? speed(v.speedKmh) : 'No fix'}</dd>
            </div>
            <div>
              <dt>Last GPS fix</dt>
              <dd>{v.onDuty ? new Date(v.lastSeenAt).toLocaleString() : 'Waiting'}</dd>
            </div>
          </dl>
        </article>
        <article className="device-health">
          <h2>Tracker battery</h2>
          <div className="battery-row">
            <div
              className="battery-arc"
              style={{ '--charge': (v.onDuty ? v.batteryPct : 0) * 1.8 + 'deg' } as React.CSSProperties}
            >
              <b>{v.onDuty ? v.batteryPct + '%' : '—'}</b>
            </div>
            <div>
              <small>Power</small>
              <b>{!v.onDuty ? 'Waiting' : v.isCharging ? 'Charging' : 'On battery'}</b>
              <small>GPS accuracy</small>
              <b>
                {v.onDuty && v.accuracyM != null ? '±' + Math.round(v.accuracyM) + ' m' : 'Unknown'}
              </b>
            </div>
          </div>
        </article>
      </div>
      {vehicles.length > 1 && (
        <div className="truck-strip">
          {vehicles.map((item) => (
            <button
              key={item.vehicleId}
              aria-pressed={item.vehicleId === v.vehicleId}
              onClick={() => pick(item.vehicleId)}
            >
              <span>
                <b>{item.registrationNumber}</b>
                <small>{item.vehicleLabel}</small>
              </span>
              <TruckArt color={color(item)} />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
