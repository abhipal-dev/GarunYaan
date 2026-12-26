'use client';

import { useState } from 'react';
import { ArrowRight, ChartSpline, MapPinned, Navigation, Radio, Smartphone } from 'lucide-react';

const views = [
  { icon: MapPinned, title: 'Follow a vehicle', detail: 'Select a tracker to see its last reported position. Check when the phone sent that fix before giving a customer an ETA.' },
  { icon: Smartphone, title: 'Check the driver’s phone', detail: 'Compare battery level and update time across vehicles. A parked truck and a phone that stopped reporting need different follow-ups.' },
  { icon: ChartSpline, title: 'Review a trip', detail: 'Look for dips in recorded speed, then check the route history to see where the vehicle slowed down.' },
];

function RouteIllustration() {
  return (
    <svg viewBox="0 0 520 300" className="peek-route" aria-hidden="true">
      <defs>
        <pattern id="peek-streets" width="86" height="68" patternUnits="userSpaceOnUse" patternTransform="rotate(-19)">
          <rect width="86" height="68" fill="#e7eef7"/>
          <path d="M0 0H86V68H0Z M0 34H86 M42 0V34 M20 34V68" fill="none" stroke="white" strokeWidth="4"/>
        </pattern>
      </defs>
      <rect width="520" height="300" fill="url(#peek-streets)"/>
      <path fill="#bce7d5" d="M0 35L105 0H154L169 45L10 101Z M264 212L355 180L400 300H294Z M418 52L520 22V76L437 105Z"/>
      <path d="M346 -10C305 66 443 110 395 183S444 270 476 316" stroke="#9ed5fc" strokeWidth="31" fill="none"/>
      <path d="M-20 195L530 8M210 -10L318 305M-20 298L540 108M-20 81L540 254" stroke="white" strokeWidth="11" fill="none"/>
      <path d="M27 179L120 148Q128 146 135 148L243 182Q276 193 263 156L247 110Q244 104 254 101L422 45" stroke="#fff" strokeWidth="11" strokeLinejoin="round" fill="none"/>
      <path d="M27 179L120 148Q128 146 135 148L243 182Q276 193 263 156L247 110Q244 104 254 101L422 45" stroke="#235ff1" strokeWidth="6" strokeLinecap="round" fill="none"/>
      <circle cx="27" cy="179" r="7" fill="#162f5d" stroke="white" strokeWidth="3"/>
      <circle cx="422" cy="45" r="7" fill="#039b74" stroke="white" strokeWidth="3"/>
      <circle cx="285" cy="91" r="32" fill="#2967f028"/>
      <circle cx="285" cy="91" r="19" fill="#245de5" stroke="white" strokeWidth="3"/>
      <path d="M276 85L296 87L281 100L283 91Z" fill="white"/>
      <g fontSize="14" fontWeight="600" fill="#536c8f"><text x="46" y="132">Depot</text><text x="153" y="60">City centre</text></g>
    </svg>
  );
}

export function ProductPreview() {
  const [active, setActive] = useState(0);
  return (
    <section className="wrap story product-peek" aria-label="Product preview">
      <div>
        <div className="eyebrow">Inside GarunYaan</div>
        <h2>One trip, from phone to dispatch desk</h2>
        <div className="peek-options">
          {views.map(({icon: Icon, title, detail}, i) => (
            <button type="button" key={title} aria-pressed={active === i} onClick={() => setActive(i)}>
              <Icon size={20}/><strong>{title}</strong>
              {active === i && <span>{detail}</span>}
            </button>
          ))}
        </div>
        <a href="#demo">Explore the sample fleet <ArrowRight size={17}/></a>
      </div>
      <figure className="peek-stage" data-view={active}>
        <figcaption><Radio size={16}/> Fleet preview <span>Sample data</span></figcaption>
        <div className="peek-stack">
          <div className="peek-map">
            <header><Navigation size={15}/> GY-200 <span>Moving</span></header>
            <RouteIllustration/>
          </div>
          <div className="peek-phone">
            <div className="peek-notch"/>
            <header>Trackers</header>
            <img src="/images/excerpt-mobile.webp" loading="lazy" width="339" height="186" alt="Mobile tracker list showing GY-200 moving at 30 km/h with 80% battery"/>
            <div className="peek-sync"><Radio size={15}/> Updated 1s ago</div>
          </div>
          <div className="peek-chart">
            <header>Speed history <span>km/h</span></header>
            <img src="/images/excerpt-charts.webp" loading="lazy" width="526" height="198" alt="Dashboard speed history from 9:06 am to 2:03 pm, with three stops"/>
          </div>
        </div>
      </figure>
    </section>
  );
}
