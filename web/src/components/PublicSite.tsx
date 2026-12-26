'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { ThemeToggle } from './Preferences';
import { TryDemoControl } from './TryDemoControl';
import { loginPath } from '@/lib/preferences';
import { currentUser } from '@/lib/session';

const showcase = process.env.NEXT_PUBLIC_SHOWCASE === 'true';
const pages = ['Features', 'How it works', 'Solutions', 'Pricing', 'About', 'FAQ', 'Contact'];
function url(label: string) {
  return (pages.includes(label) ? '/#' : '/') + label.toLowerCase().replaceAll(' ', '-');
}

export function PublicSite({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [path, setPath] = useState('');
  useEffect(() => {
    if (showcase) return;
    let active = true;
    currentUser().then((user) => {
      if (active && user) {
        router.replace(loginPath(user));
      }
    });
    return () => {
      active = false;
    };
  }, [router]);
  useEffect(() => {
    const sections = pages
      .map((page) => document.getElementById(url(page).slice(2)))
      .filter(Boolean) as HTMLElement[];
    function current() {
      const visible = sections.filter((el) => el.getBoundingClientRect().top <= 130);
      const section =
        window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2
          ? sections.at(-1)
          : visible.at(-1);
      setPath(section ? '/#' + section.id : '');
    }
    current();
    window.addEventListener('scroll', current, { passive: true });
    return () => window.removeEventListener('scroll', current);
  }, []);
  return (
    <div className="public-site">
      <header className="site-head">
        <div className="wrap">
          <Link href="/#top" aria-label="GarunYaan home">
            <BrandLogo compact />
          </Link>
          <nav className={open ? 'expanded' : ''}>
            {pages.map((page) => (
              <Link
                key={page}
                href={url(page)}
                aria-current={path === url(page) ? 'location' : undefined}
                onClick={() => setOpen(false)}
              >
                {page}
              </Link>
            ))}
          </nav>
          <div className="flex gap-2 items-center">
            <ThemeToggle />
            {!showcase && <TryDemoControl variant="header" />}
            <Link className="login-link" href={showcase ? '/#product-tour' : '/login'}>
              {showcase ? 'Tour' : 'Log in'}
            </Link>
            <Link className="primary" href={showcase ? '/#demo' : '/signup'}>
              {showcase ? 'Try demo' : 'Get started'} <ArrowUpRight size={15} />
            </Link>
            <button
              className="menu-toggle"
              aria-label="Menu"
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      {children}
      <footer>
        <div className="wrap">
          <div>
            <Link href="/">
              <BrandLogo dark />
            </Link>
            <p className="mt-4 text-sm text-slate-300">Phone-based tracking for dispatch teams.</p>
          </div>
          <nav>
            {[...pages, 'Privacy', ...(showcase ? [] : ['Login', 'Signup'])].map((page) => (
              <Link key={page} href={url(page)}>
                {page}
              </Link>
            ))}
          </nav>
        </div>
      </footer>
    </div>
  );
}
