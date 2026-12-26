export const accents = {
  Blue: '#2563eb',
  Indigo: '#4f46e5',
  Emerald: '#059669',
  Teal: '#0d9488',
  Violet: '#7c3aed',
  Orange: '#f97316',
  Rose: '#e11d48',
  Cyan: '#0891b2',
};
export const defaults = {
  language: 'en',
  mode: 'light',
  accent: accents.Violet,
  density: 'comfortable',
  scale: 'default',
  reduce: false,
  unit: 'kmh',
  distanceUnit: 'km',
  coordFormat: 'dd',
  date: 'en-IN',
  clock: 'auto',
  landing: 'default',
  rtl: false,
  map: 'auto',
  mapZoom: '13',
  mapAutoFollow: true,
  mapShowLabels: true,
  mapShowLandmarks: true,
  limits: {battery:20, speed:80, accuracy:50},
  hiddenStats: [] as string[],
  mapFirst: false,
  favorites: [] as string[],
  recent: [] as string[],
};
export type Preferences = typeof defaults;

// Also serialized into the document head so the first paint uses the saved palette.
export function applyAppearance(p: Partial<Preferences>) {
  const html = document.documentElement;
  const dark = ['dark', 'midnight', 'amoled'].includes(p.mode || '');
  html.dataset.theme = dark ? 'dark' : 'light';
  html.dataset.density = p.density || 'comfortable';
  html.dataset.scale = p.scale || 'default';
  html.dataset.motion = p.reduce ? 'reduced' : 'auto';
  html.dataset.map = p.map || 'auto';
  html.dir = p.rtl ? 'rtl' : 'ltr';
  const accent = /^#[a-f0-9]{6}$/i.test(p.accent || '') ? p.accent! : '#7c3aed';
  const rgb = [1, 3, 5].map((i) => parseInt(accent.slice(i, i + 2), 16));
  function luminance(values: number[]) {
    return values.reduce(
      (sum, n, i) =>
        sum + [0.2126, 0.7152, 0.0722][i] * (n <= 10 ? n / 3294.6 : ((n / 255 + 0.055) / 1.055) ** 2.4),
      0
    );
  }
  const ink = [...rgb];
  while (dark ? luminance(ink) < 0.4 : luminance(ink) > 0.145) {
    for (let i = 0; i < 3; i++)
      ink[i] += dark ? Math.ceil((255 - ink[i]) * 0.12) : -Math.ceil(ink[i] * 0.1);
  }
  html.style.setProperty('--accent', accent);
  html.style.setProperty('--primary', 'rgb(' + ink.join(',') + ')');
  html.style.setProperty('--primary-fg', dark ? '#090e1a' : '#fff');
}
export function preferenceId() {
  try {
    return sessionStorage.getItem('gy.account') || 'public';
  } catch {
    return 'public';
  }
}
export function activateAccount(id: string, unit?: string) {
  try {
    if (unit && !localStorage.getItem('gy.ui.' + id) && !localStorage.getItem('gy.speed.' + id)) {
      localStorage.setItem('gy.ui.' + id, JSON.stringify({ unit }));
    }
  } catch {
    /* Browser storage may be disabled. */
  }
  try {
    sessionStorage.setItem('gy.account', id);
  } catch {
    /* In-memory preferences still work. */
  }
  window.dispatchEvent(new CustomEvent('gy-account', { detail: id }));
}
export function savedPreferences(id: string): Preferences {
  try {
    const value = JSON.parse(localStorage.getItem('gy.ui.' + id) || '{}');
    return {
      ...defaults,
      ...value,
      mode: ['dark', 'midnight', 'amoled'].includes(value.mode) ? 'dark' : 'light',
      unit: value.unit || localStorage.getItem('gy.speed.' + id) || 'kmh',
    };
  } catch {
    return defaults;
  }
}
export function loginPath(user: { id: string; role: string; speedUnit?: string }) {
  activateAccount(user.id, user.speedUnit);
  const home = user.role === 'root' ? '/root' : user.role === 'admin' ? '/admin' : '/fleet';
  const landing = savedPreferences(user.id).landing;
  if (landing === 'map') return home === '/admin' ? home : '/fleet#live';
  if (landing === 'trackers' || (landing === 'users' && home !== '/fleet')) return home + '#' + landing;
  return home;
}
