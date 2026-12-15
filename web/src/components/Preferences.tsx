'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Moon, Sun, Monitor, Check } from 'lucide-react';
import {
  accents,
  applyAppearance,
  defaults,
  preferenceId,
  savedPreferences,
  type Preferences,
} from '@/lib/preferences';
import type { AuthUser } from '@shared/types';

interface PreferenceContext {
  prefs: Preferences;
  update: (patch: Partial<Preferences>) => void;
  failed: boolean;
}
const Context = createContext<PreferenceContext | null>(null);
export function usePreferences() {
  const value = useContext(Context);
  if (!value) throw new Error('Missing PreferencesProvider');
  return value;
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [prefs, set] = useState(defaults);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const load = () => {
      const next = savedPreferences(preferenceId());
      set(next);
      applyAppearance(next);
    };
    const media = matchMedia('(prefers-color-scheme: dark)');
    load();
    window.addEventListener('storage', load);
    window.addEventListener('gy-account', load);
    media.addEventListener('change', load);
    return () => {
      window.removeEventListener('storage', load);
      window.removeEventListener('gy-account', load);
      media.removeEventListener('change', load);
    };
  }, []);
  function update(patch: Partial<Preferences>) {
    const next = { ...prefs, ...patch };
    set(next);
    applyAppearance(next);
    try {
      localStorage.setItem('gy.ui.' + preferenceId(), JSON.stringify(next));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }
  return <Context.Provider value={{ prefs, update, failed }}>{children}</Context.Provider>;
}

export function ThemeToggle() {
  const { prefs, update } = usePreferences();
  const [Icon, next] =
    prefs.mode === 'light'
      ? ([Sun, 'dark'] as const)
      : prefs.mode === 'dark'
        ? ([Moon, 'system'] as const)
        : ([Monitor, 'light'] as const);
  const title = 'Theme · ' + prefs.mode + ' · Switch to ' + next;
  return (
    <button
      type="button"
      className="theme-switch"
      title={title}
      aria-label={title}
      onClick={() => update({ mode: next })}
    >
      <Icon size={17} />
    </button>
  );
}

export function Settings({ user }: { user: AuthUser }) {
  const { prefs: p, update, failed } = usePreferences();
  const [tab, setTab] = useState('Appearance');
  function select(key: keyof Preferences, label: string, choices: Record<string, string>) {
    return (
      <label className="pref-row">
        {label}
        <select
          aria-label={label}
          value={String(p[key])}
          onChange={(e) => update({ [key]: e.target.value })}
        >
          {Object.entries(choices).map(([id, text]) => (
            <option key={id} value={id}>
              {text}
            </option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <div className="settings-panel">
      <nav className="flex flex-wrap gap-2">
        {['Appearance', 'Map & region', 'Account'].map((label) => (
          <button key={label} aria-pressed={label === tab} onClick={() => setTab(label)}>
            {label}
          </button>
        ))}
      </nav>
      {tab === 'Appearance' && (
        <>
          {select('mode', 'Theme', { system: 'System', light: 'Light', dark: 'Dark' })}
          <div className="space-y-3">
            <p>Accent colour</p>
            <div className="flex flex-wrap gap-2">
              {Object.entries(accents).map(([name, color]) => (
                <button
                  key={name}
                  title={name}
                  aria-label={name}
                  aria-pressed={color === p.accent}
                  className="swatch"
                  style={{ background: color }}
                  onClick={() => update({ accent: color })}
                >
                  {color === p.accent && <Check size={17} />}
                </button>
              ))}
              <input
                type="color"
                value={p.accent}
                aria-label="Custom accent"
                onChange={(e) => update({ accent: e.target.value })}
              />
            </div>
            <div className="preview-strip">
              <span className="size-2 rounded-full bg-[var(--accent)]" />
              Workspace preview <span className="primary ms-auto">Selected</span>
            </div>
          </div>
          {select('density', 'Interface density', {
            compact: 'Compact',
            comfortable: 'Comfortable',
            spacious: 'Spacious',
          })}
          {select('scale', 'Text size', { small: 'Small', default: 'Default', large: 'Large' })}
          <label className="pref-row">
            Reduce motion
            <input
              type="checkbox"
              checked={p.reduce}
              onChange={(e) => update({ reduce: e.target.checked })}
            />
          </label>
        </>
      )}
      {tab === 'Map & region' && (
        <>
          {user.role === 'root' &&
            select('language', 'Console language', { en: 'English', hi: 'हिन्दी', ar: 'العربية' })}
          {select('unit', 'Speed units', { kmh: 'km/h', mph: 'mph' })}
          {select('map', 'Map colours', { auto: 'Match theme', light: 'Day', dark: 'Night' })}
          {select('date', 'Date format', {
            'en-IN': 'DD/MM/YYYY',
            'en-US': 'MM/DD/YYYY',
            'sv-SE': 'YYYY-MM-DD',
          })}
          {select('clock', 'Time format', { auto: 'System', '12': '12 hours', '24': '24 hours' })}
          <label className="pref-row">
            Right-to-left layout
            <input
              type="checkbox"
              checked={p.rtl}
              onChange={(e) => update({ rtl: e.target.checked })}
            />
          </label>
        </>
      )}
      {tab === 'Account' && (
        <>
          <div className="preview-strip">
            <div>
              <strong>{user.fullName}</strong>
              <p>
                @{user.username} · {user.fleetName}
              </p>
            </div>
          </div>
          <p className="pref-row">
            Role <strong>{user.role}</strong>
          </p>
          <p className="pref-row">
            Account <strong>{user.status}</strong>
          </p>
          {select('landing', 'After login', {
            default: 'Role default',
            map: 'Live map',
            trackers: 'Trackers',
            ...(['root', 'admin'].includes(user.role) ? { users: 'Users' } : {}),
          })}
        </>
      )}
      <div className="flex flex-wrap justify-between gap-2 text-xs">
        <span role="status">
          {failed
            ? 'Storage unavailable. Changes are temporary.'
            : 'Saved on this browser for @' + user.username}
        </span>
        <button className="ink" onClick={() => update(defaults)}>
          Reset preferences
        </button>
      </div>
    </div>
  );
}
