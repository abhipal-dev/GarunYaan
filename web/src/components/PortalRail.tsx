import { useEffect, useState } from 'react';
import {
  Menu,
  Route,
  Settings,
  ChartPie,
  PanelLeft,
  LayoutGrid,
  RadioTower,
  Users,
  Languages,
  ChartColumn,
  Smartphone,
  Play,
} from 'lucide-react';
import { useModalFocus } from './ui/Feedback';
import type { AuthUser } from '@shared/types';
import Link from 'next/link';

import { workspaceModules, type ModuleId } from './root/AppLauncherModal';
const icons = {
  map: LayoutGrid,
  overview: ChartPie,
  trackers: RadioTower,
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
}: {
  user: AuthUser;
  t?: (key: string, fallback: string) => string;
  active: string;
  go: (id: ModuleId) => void;
}) {
  const key = 'gy.rail.' + user.id;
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
  const items = workspaceModules(user, t);
  const groups = [
    ['Workspace', ['map', 'overview', 'history', 'reports']],
    ['Management', ['trackers', 'users', 'languages', 'settings']],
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
        <Link href="/" title="GarunYaan">
          <img width="36" height="36" alt="GarunYaan" src="/images/garunyaan-icon.svg" />
          <span>GarunYaan</span>
        </Link>
        <button
          title="Toggle navigation"
          aria-label="Toggle navigation"
          aria-expanded={expanded}
          onClick={() => {
            if (mobile) return setDrawer(false);
            setOpen(!open);
            try {
              localStorage.setItem(key, String(!open));
            } catch {}
          }}
        >
          <PanelLeft size={17} />
          <span>{mobile ? 'Close' : 'Collapse'}</span>
        </button>
        {groups.map(([title, ids]) => {
          const allowed = items.filter((item) => ids.some((id) => id === item.id));
          return allowed.length ? (
            <div key={title}>
              <small>{title}</small>
              {allowed.map(({ id, label }) => {
                const Icon = icons[id];
                return (
                  <button
                    key={id}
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
                );
              })}
            </div>
          ) : null;
        })}
        <div className="rail-user" title={user.fullName}>
          <b>{user.fullName.slice(0, 1)}</b>
          <span>
            {user.fullName}
            <em>{user.role}</em>
          </span>
        </div>
      </nav>
    </>
  );
}
