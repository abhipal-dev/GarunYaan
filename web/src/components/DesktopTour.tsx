'use client';

import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';

const screens = [
  ['overview', 'Fleet dashboard', 'Compare vehicles on the map with their latest speed, battery level and update time.'],
  ['city', 'City map', 'See how the fleet is spread across Agra. Fit all brings trackers with a location into one view.'],
  ['map', 'Vehicle tracking', 'Follow one vehicle at street level while keeping the rest of the tracker list in sight.'],
  ['analytics', 'Trip analytics', 'Compare recorded distance with speed and phone battery over the same period.'],
  ['activity', 'GPS activity', 'Check the accuracy of position updates and see how often the phone reported movement or a stop.'],
  ['alerts', 'Alert log', 'Review the time and location of each alert. These demo entries flag simulated GPS readings.'],
  ['night', 'Night map', 'Switch to a darker map for evening dispatch shifts.'],
];

export function DesktopTour() {
  const [index, setIndex] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const start = useRef<number | null>(null);
  const [file, title, description] = screens[index];
  const move = (by: number) => setIndex(i => (i + by + screens.length) % screens.length);
  const controls = (
    <div className="tour-controls">
      <button type="button" aria-label="Previous screenshot" onClick={() => move(-1)}><ChevronLeft size={19}/></button>
      <span>{index + 1} / {screens.length}</span>
      <button type="button" aria-label="Next screenshot" onClick={() => move(1)}><ChevronRight size={19}/></button>
    </div>
  );
  const src = '/images/desktop-' + file + '.webp';
  return (
    <section className="wrap story desktop-tour" id="product-tour" aria-label="Desktop screenshots"
      onKeyDown={e => {
        if (e.key === 'ArrowLeft') move(-1);
        if (e.key === 'ArrowRight') move(1);
      }}>
      <div className="eyebrow">Desktop tour · Demo fleet</div>
      <div className="tour-row"><h2>Explore the dispatch dashboard</h2>{controls}</div>
      <div className="tour-tabs">
        {screens.map(([id, name], i) => (
          <button type="button" key={id} aria-pressed={i === index} onClick={() => setIndex(i)}>{name}</button>
        ))}
      </div>
      <figure>
        <button type="button" className="tour-screen" aria-label={'Enlarge ' + title} onClick={() => dialog.current?.showModal()}
          onTouchStart={e => {start.current = e.touches[0].clientX}}
          onTouchEnd={e => {
            if (start.current === null) return;
            const dx = e.changedTouches[0].clientX - start.current;
            if (Math.abs(dx) > 45) {e.preventDefault(); move(dx < 0 ? 1 : -1)}
            start.current = null;
          }}>
          <img key={file} src={src} alt={title} loading="lazy"/>
        </button>
        <figcaption className="tour-row">
          <div aria-live="polite"><strong>{title}</strong><p>{description}</p></div>
          <button type="button" onClick={() => dialog.current?.showModal()}><Expand size={16}/> Enlarge</button>
        </figcaption>
      </figure>
      {['overview','map','city','night'].includes(file) && (
        <small className="block mt-2 text-end text-subtle">
          Map data © <a className="underline" href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>
        </small>
      )}
      <dialog className="tour-dialog" ref={dialog} aria-label="Enlarged screenshot">
        <div className="tour-row"><strong aria-live="polite">{title}</strong>{controls}
          <button type="button" aria-label="Close screenshot" onClick={() => dialog.current?.close()}><X size={18}/></button>
        </div>
        <div className="tour-zoom" key={file}><img src={src} alt={description}/></div>
      </dialog>
    </section>
  );
}
