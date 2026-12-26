import { useRouter } from 'next/navigation';
import { usePreferences } from './Preferences';
import { useEffect, useState } from 'react';
import {
  Menu,
  Route,
  Settings,
  ChartPie,
  ChevronsLeft,
  ChevronsRight,
  X,
  LayoutGrid,
  RadioTower,
  Users,
  Languages,
  ChartColumn,
  Smartphone,
  Play,
  Shapes,
  Lock,
} from 'lucide-react';
import { useModalFocus } from './ui/Feedback';
import type { AuthUser } from '@shared/types';

import { workspaceModules, type ModuleId } from './root/AppLauncherModal';
const icons = {
  map: LayoutGrid,
  overview: ChartPie,
  trackers: RadioTower,
  icons: Shapes,
  users: Users,
  languages: Languages,
  phone: Smartphone,
  preview: Play,
  history: Route,
  reports: ChartColumn,
  settings: Settings,
};
export function PortalRail({
  user,
  t,
  active,
  go,
  guestPreview = false,
}: {
  user: AuthUser | null;
  t?: (key: string, fallback: string) => string;
  active: string;
  go: (id: ModuleId) => void;
  guestPreview?: boolean;
}) {
  const router = useRouter();
  const key = 'gy.rail.' + (user?.id || 'guest-preview');
  const [open, setOpen] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [drawer, setDrawer] = useState(false);
  useModalFocus(drawer);
  useEffect(() => {
    const screen = matchMedia('(max-width: 900px)');
    const resize = () => {
      setMobile(screen.matches);
      setDrawer(false);
    };
    resize();
    screen.addEventListener('change', resize);
    try {
      const saved = localStorage.getItem(key);
      setOpen(saved === null ? innerWidth >= 1440 : saved === 'true');
    } catch {}
    return () => screen.removeEventListener('change', resize);
  }, [key]);
  const expanded = mobile ? drawer : open;
  const items = user ? workspaceModules(user, t) : [];
  const { prefs, update } = usePreferences();
  const shortcuts = [...new Set([...prefs.favorites, ...prefs.recent])]
    .map(id => items.find(item => item.id === id)).filter(item => !!item);
  const [hidden, setHidden] = useState<string[]>([]);
  const groups = [
    ['Workspace', ['map', 'overview', 'history', 'reports']],
    ['Management', ['trackers', 'icons', 'users', 'languages', 'settings']],
    ['Simulation', ['phone', 'preview']],
  ] as const;
  return (
    <>
      <button className="rail-trigger" aria-label="Open navigation" onClick={() => setDrawer(true)}>
        <Menu size={20} />
      </button>
      {drawer && (
        <button
          className="rail-shade"
          tabIndex={-1}
          aria-label="Dismiss menu"
          onClick={() => setDrawer(false)}
        />
      )}
      <nav
        className="portal-rail"
        aria-label="Workspace"
        data-open={expanded}
        role={drawer ? 'dialog' : undefined}
        aria-modal={drawer || undefined}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setDrawer(false);
        }}
      >
        <div className="rail-head">
          <button
            type="button"
            className="rail-brand text-left cursor-pointer"
            title="GarunYaan"
            onClick={() => {
              setDrawer(false);
              go(user?.role === 'root' ? 'overview' : 'map');
            }}
          >
            <img width="34" height="34" alt="GarunYaan" src="/images/garunyaan-icon.svg" />
            <span>GarunYaan</span>
          </button>
          <button
            type="button"
            className="rail-collapse-btn"
            title={mobile ? 'Close menu' : expanded ? 'Collapse sidebar' : 'Expand sidebar'}
            aria-label={mobile ? 'Close menu' : expanded ? 'Collapse sidebar' : 'Expand sidebar'}
            aria-expanded={expanded}
            onClick={() => {
              if (mobile) return setDrawer(false);
              setOpen(!open);
              try {
                localStorage.setItem(key, String(!open));
              } catch {}
            }}
          >
            {mobile ? (
              <X size={16} />
            ) : expanded ? (
              <ChevronsLeft size={16} />
            ) : (
              <ChevronsRight size={16} />
            )}
          </button>
        </div>
        {expanded && shortcuts.length > 0 && <div>
          <small>Favorites & recent</small>
          {shortcuts.map(({ id, label }) => {
            const Icon = icons[id];
            return <button key={id} onClick={() => {setDrawer(false); go(id)}}>
              <Icon size={16}/><span>{label}</span>
            </button>
          })}
        </div>}
        {guestPreview && !user ? (
          <>
            <div>
              <small>Workspace</small>
              <section className="gy-rail-item">
                <button
                  type="button"
                  title="Fleet Preview"
                  aria-label="Fleet Preview"
                  aria-current="page"
                  onClick={() => {
                    setDrawer(false);
                    go('preview');
                  }}
                >
                  <LayoutGrid size={18} />
                  <span>Fleet Preview</span>
                </button>
              </section>
            </div>
            <div>
              <small>{expanded ? 'Included with free account' : 'Full access'}</small>
              {[
                { label: 'Phone Pairing', Icon: Smartphone },
                { label: 'Trip History', Icon: Route },
                { label: 'Reports', Icon: ChartColumn },
                { label: 'Trackers & Icons', Icon: RadioTower },
              ].map(({ label, Icon }) => (
                <section className="gy-rail-item" key={label}>
                  <button
                    type="button"
                    title={`${label} — Create a free account to unlock`}
                    aria-label={`${label} (Create a free account)`}
                    onClick={() => {
                      setDrawer(false);
                      router.push('/signup');
                    }}
                  >
                    <Icon size={18} />
                    <span className="flex-1 text-left">{label}</span>
                    {expanded && <Lock size={13} className="opacity-60 shrink-0" />}
                  </button>
                </section>
              ))}
            </div>
          </>
        ) : (
          groups.map(([title, ids]) => {
            const allowed = items.filter((item) => ids.some((id) => id === item.id));
            return allowed.length ? (
              <div key={title}>
                <small><button tabIndex={expanded ? 0 : -1} className="gy-group" aria-expanded={!hidden.includes(title)}
                  onClick={() => setHidden(old => old.includes(title) ? old.filter(x => x !== title) : [...old,title])}>
                  {title} {hidden.includes(title) ? '+' : '−'}
                </button></small>
                {(!expanded || !hidden.includes(title)) && allowed.map(({ id, label }) => {
                  const Icon = icons[id];
                  return (
                    <section className="gy-rail-item" key={id}>
                    <button
                      title={label}
                      aria-label={label}
                      aria-current={active === id ? 'page' : undefined}
                      onClick={() => {
                        setDrawer(false);
                        go(id);
                      }}
                    >
                      <Icon size={18} />
                      <span>{label}</span>
                    </button>
                    {expanded && <button className="gy-pin" aria-label={'Favorite ' + label}
                      aria-pressed={prefs.favorites.includes(id)}
                      onClick={() => update({ favorites: prefs.favorites.includes(id)
                        ? prefs.favorites.filter(x => x !== id) : [...prefs.favorites,id] })}>
                      {prefs.favorites.includes(id) ? '★' : '☆'}
                    </button>}
                    </section>
                  );
                })}
              </div>
            ) : null;
          })
        )}
        <div className="rail-user" title={user ? user.fullName : 'Guest · Fleet Preview'}>
          <b>{user ? user.fullName.slice(0, 1) : 'G'}</b>
          <span>
            {user ? user.fullName : 'Guest'}
            <em>{user ? user.role : 'Fleet Preview'}</em>
          </span>
        </div>
      </nav>
    </>
  );
}
