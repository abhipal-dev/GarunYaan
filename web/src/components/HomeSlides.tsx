'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { usePreferences } from './Preferences';

const AUTO_MS = 4000;
const MANUAL_MS = 6000;
const covers = [
  [
    'journey-driver',
    'Driver looking ahead with a phone mounted beside the wheel at sunrise',
    'On the road',
    'Android phone tracking',
  ],
  [
    'journey-dispatch',
    'A dispatcher reviewing fleet routes overlooking a truck depot',
    'At the desk',
    'Live fleet monitoring',
  ],
  [
    'journey-ghats',
    'A truck following a winding mountain road',
    'Between towns',
    'Offline GPS recording',
  ],
];
const setupPhotos = ['fleet-hub', 'dashboard-phone', 'hero-fleet-showcase'];
const fleetPhotos = [
  'cards/cargo-fleet',
  'cards/realtime-highway',
  'fleet-hub',
  'cards/school-bus',
  'cards/driver-phone',
  'dashboard-phone',
  'cards/geofence-depot',
];

function useRotation(count: number) {
  const { prefs } = usePreferences();
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);
  const [holdUntil, setHoldUntil] = useState(0);
  const [reduced, setReduced] = useState(true);
  const [hidden, setHidden] = useState(false);
  const touch = useRef<number | null>(null);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const motion = () => setReduced(media.matches || prefs.reduce);
    const visibility = () => setHidden(document.hidden);
    motion();
    visibility();
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.intersectionRatio >= 0.25),
      { threshold: 0.25 }
    );
    if (ref.current) observer.observe(ref.current);
    document.addEventListener('visibilitychange', visibility);
    media.addEventListener('change', motion);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', visibility);
      media.removeEventListener('change', motion);
    };
  }, [prefs.reduce]);
  const running = visible && !hidden && !paused && !reduced;
  useEffect(() => {
    if (!running) return;
    const remaining = holdUntil - Date.now();
    const timeout = window.setTimeout(
      () => {
        setIndex((i) => (i + 1) % count);
        setHoldUntil(0);
      },
      remaining > 0 ? remaining : AUTO_MS
    );
    return () => window.clearTimeout(timeout);
  }, [count, index, holdUntil, running]);
  function pick(i: number) {
    setIndex((i + count) % count);
    setHoldUntil(Date.now() + MANUAL_MS);
  }
  const swipe = {
    onTouchStart: (e: React.TouchEvent) => {
      touch.current = e.touches[0].clientX;
    },
    onTouchEnd: (e: React.TouchEvent) => {
      if (touch.current === null) return;
      const delta = e.changedTouches[0].clientX - touch.current;
      if (Math.abs(delta) > 55) pick(index + (delta < 0 ? 1 : -1));
      touch.current = null;
    },
  };
  return {
    index,
    pick,
    ref,
    swipe,
    running,
    paused,
    reduced,
    holdUntil,
    count,
    toggle: () => {
      setPaused(!paused);
      setHoldUntil(0);
    },
  };
}
type Rotation = ReturnType<typeof useRotation>;

function Controls({ slider, label }: { slider: Rotation; label: string }) {
  const { index, pick, count, paused, reduced, toggle, holdUntil, running } = slider;
  return (
    <div className="slide-controls">
      <div className="slide-counter">
        {String(index + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
      </div>
      <div className="slide-progress" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
          <span key={i} className={i === index ? 'current' : ''}>
            {i === index && (
              <i
                key={String(holdUntil) + String(running)}
                style={{
                  animationDuration: (holdUntil ? MANUAL_MS : AUTO_MS) + 'ms',
                  animationPlayState: running ? 'running' : 'paused',
                }}
              />
            )}
          </span>
        ))}
      </div>
      <button aria-label={'Previous ' + label} onClick={() => pick(index - 1)}>
        <ChevronLeft size={18} />
      </button>
      {!reduced && (
        <button aria-label={(paused ? 'Play ' : 'Pause ') + label} onClick={toggle}>
          {paused ? <Play size={15} /> : <Pause size={15} />}
        </button>
      )}
      <button aria-label={'Next ' + label} onClick={() => pick(index + 1)}>
        <ChevronRight size={18} />
      </button>
    </div>
  );
}

function Photos({
  photos,
  slider,
  hero = false,
}: {
  photos: string[][];
  slider: Rotation;
  hero?: boolean;
}) {
  return (
    <div className="slide-photos" {...slider.swipe}>
      {photos.map(([file, description], i) => (
        <img
          key={file}
          src={'/images/' + file + (hero ? '-1920.webp' : '.jpg')}
          srcSet={hero ? '/images/' + file + '-960.webp 960w, /images/' + file + '-1920.webp 1920w' : undefined}
          sizes={hero ? '100vw' : undefined}
          decoding="async"
          alt={description}
          aria-hidden={i !== slider.index}
          className={i === slider.index ? 'show' : ''}
          loading={hero ? 'eager' : 'lazy'}
          fetchPriority={hero && i === 0 ? 'high' : 'low'}
        />
      ))}
    </div>
  );
}

export function PhotoHero({ children }: { children: ReactNode }) {
  const slider = useRotation(covers.length);
  const [, , place, subject] = covers[slider.index];
  return (
    <div className="photo-hero" tabIndex={0} onKeyDown={e => {
      if (e.key === 'ArrowRight') slider.pick(slider.index + 1);
      if (e.key === 'ArrowLeft') slider.pick(slider.index - 1);
    }} ref={slider.ref} aria-label="GarunYaan fleet tracking" role="region">
      <Photos photos={covers} slider={slider} hero />
      <div className="wrap hero-content">
        <div className="hero-intro">{children}</div>
        <div className="hero-foot">
          <div key={place} className="photo-caption">
            <span>{place}</span>
            {subject}
          </div>
          <Controls label="cover photo" slider={slider} />
        </div>
      </div>
    </div>
  );
}

export function StorySlider({ items, setup = false }: { items: string[][]; setup?: boolean }) {
  const slider = useRotation(items.length);
  const { index, pick } = slider;
  const photos = (setup ? setupPhotos : fleetPhotos).map((file, i) => [file, items[i][0]]);
  const [title] = items[index];
  const label = setup ? 'setup step' : 'fleet type';
  return (
    <div
      className={'story-slider ' + (setup ? 'setup-slides' : 'fleet-slides')}
      ref={slider.ref}
      role="region"
      aria-label={setup ? 'How it works' : 'Choose your fleet'}
    >
      <div className="slider-copy">
        <div className="eyebrow">{setup ? 'How it works' : 'Solutions'}</div>
        <h2>{setup ? 'Start tracking in three steps' : 'Choose your fleet'}</h2>
        <div className={setup ? 'step-buttons' : 'industry-tags'}>
          {items.map(([name], i) => (
            <button key={name} aria-pressed={i === index} onClick={() => pick(i)}>
              {setup && <span>{i + 1}</span>}
              {name}
            </button>
          ))}
        </div>
        <div className="slide-stack" aria-live={slider.running ? 'off' : 'polite'}>
          {items.map(([name, body, detail], i) => (
            <div
              className={i === index ? 'slide-description active' : 'slide-description'}
              aria-hidden={i !== index}
              key={name}
            >
              <p>{body}</p>
              <p>{detail}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="slide-frame">
        <Photos photos={photos} slider={slider} />
        <div className="frame-caption">
          <strong>{title}</strong>
          <Controls label={label} slider={slider} />
        </div>
      </div>
    </div>
  );
}
