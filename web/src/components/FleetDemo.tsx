'use client';

import { useState } from 'react';
import { BatteryMedium, Navigation, Pause, Play, Radio, Truck } from 'lucide-react';

const examples = [
  {
    plate: 'UP 80 · 1042',
    name: 'Tata Ace',
    route: 'Depot to market',
    state: 'Moving',
    speed: 42,
    battery: 82,
    road: 'M50 204 H146 Q160 204 160 190 V122 Q160 108 174 108 H305 Q320 108 320 93 V72 Q320 58 334 58 H466',
  },
  {
    plate: 'DL 01 · 8891',
    name: 'Cargo van',
    route: 'Warehouse pickup',
    state: 'Stopped',
    speed: 0,
    battery: 64,
    road: 'M50 204 H146 Q160 204 160 190 V122 Q160 108 174 108 H254',
  },
  {
    plate: 'UP 85 · 3216',
    name: 'Delivery truck',
    route: 'West depot run',
    state: 'Moving',
    speed: 31,
    battery: 91,
    road: 'M50 204 H305 Q320 204 320 189 V159 Q320 146 334 146 H388 Q404 146 404 130 V73 Q404 58 419 58 H466',
  },
];

export function FleetDemo() {
  const [selection, select] = useState(0);
  const [paused, setPaused] = useState(false);
  const vehicle = examples[selection];
  return (
    <div className="dispatch-demo" aria-label="Interactive fleet example">
      <div className="demo-heading">
        <span>
          <Radio size={16} /> Fleet overview
        </span>
        <span className="example-label">Simulated data</span>
        <button
          className="demo-motion"
          aria-label={paused ? 'Play route' : 'Pause route'}
          onClick={() => setPaused(!paused)}
          disabled={!vehicle.speed}
        >
          {paused ? <Play size={16} /> : <Pause size={16} />}
        </button>
      </div>
      <div className="demo-map">
        <svg viewBox="0 0 520 252" role="img" aria-label={vehicle.route} key={vehicle.plate}>
          <defs>
            <pattern id="demo-streets" width="82" height="60" patternUnits="userSpaceOnUse">
              <rect width="82" height="60" fill="#fff" />
              <rect x="2" y="2" width="48" height="32" rx="3" fill="#e2e8ed" />
              <rect x="53" y="2" width="27" height="32" rx="3" fill="#e6ebef" />
              <rect x="2" y="37" width="78" height="21" rx="3" fill="#e1e7eb" />
            </pattern>
          </defs>
          <rect width="520" height="252" fill="url(#demo-streets)" />
          <path d="M0 32H80L123 89H0ZM334 165H392V227H334ZM456 120H520V190H460Z" fill="#c5e3ce" />
          <path
            d="M216 -30Q190 45 242 87T255 177T294 270"
            stroke="#a9dcf4"
            fill="none"
            strokeWidth="22"
          />
          <path
            d="M0 108H520 M0 204H520 M0 58H520 M160 0V252 M320 0V252 M404 0V252 M320 146H520"
            stroke="#fff"
            strokeWidth="12"
          />
          <path
            d="M0 0L110 55L160 108L263 146L320 204L520 240"
            stroke="#fff"
            fill="none"
            strokeWidth="12"
          />
          <path
            d="M0 0L110 55L160 108L263 146L320 204L520 240"
            stroke="#f6c775"
            fill="none"
            strokeWidth="6"
          />
          {examples.map(
            (item, i) =>
              i !== selection && (
                <path
                  key={item.plate}
                  d={item.road}
                  fill="none"
                  stroke="#97a9bf"
                  strokeDasharray="4 5"
                  strokeWidth="3"
                />
              )
          )}
          <path d={vehicle.road} fill="none" stroke="#fff" strokeWidth="10" />
          <path d={vehicle.road} fill="none" stroke="#2362de" strokeWidth="6" strokeLinecap="round" />
          <g fontSize="12" fontWeight="600" fill="#43576e">
            <text x="22" y="230">
              Depot
            </text>
            <text x="426" y="38">
              Market
            </text>
            <text x="214" y="89">
              Warehouse
            </text>
          </g>
          <circle cx="50" cy="204" r="6" fill="#12336e" stroke="white" strokeWidth="3" />
          <circle cx="466" cy="58" r="7" fill="#f97316" stroke="white" strokeWidth="3" />
          <g
            className="demo-marker"
            style={{
              offsetPath: 'path("' + vehicle.road + '")',
              animationPlayState: paused ? 'paused' : 'running',
              animationName: vehicle.speed ? undefined : 'none',
              offsetDistance: vehicle.speed ? '43%' : '100%',
            }}
          >
            <circle r="24" fill="#2563eb" opacity=".18" />
            <circle r="14" stroke="white" strokeWidth="3" fill="#184ec5" />
            <path d="M-6 -7L9 0L-6 7L-3 0Z" fill="white" />
          </g>
        </svg>
      </div>
      <div className="demo-reading">
        <span>
          <Navigation size={15} />
          {vehicle.route}
        </span>
        <strong>{vehicle.speed} km/h</strong>
        <span>
          <BatteryMedium size={17} />
          {vehicle.battery}%
        </span>
      </div>
      <div className="demo-vehicles">
        {examples.map((item, i) => (
          <button key={item.plate} aria-pressed={selection === i} onClick={() => select(i)}>
            <Truck size={17} />
            <strong>{item.plate}</strong>
            <small>{item.name}</small>
            <span className={item.speed ? 'moving' : 'stopped'}>{item.state}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
