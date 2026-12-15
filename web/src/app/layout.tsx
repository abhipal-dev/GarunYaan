import './globals.css';
import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { PreferencesProvider } from '@/components/Preferences';
import { applyAppearance } from '@/lib/preferences';

const inter = localFont({
  src: '../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2',
  variable: '--inter',
  weight: '100 900',
  display: 'swap',
});
const jakarta = localFont({
  src: '../../node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2',
  variable: '--jakarta',
  weight: '200 800',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'GarunYaan — Connected Phone-Based Fleet Tracking',
  description:
    'Live vehicle tracking, trip routes, and multi-tenant fleet visibility using the driver phone without GPS hardware.',
  icons: {
    icon: '/images/garunyaan-icon.svg',
    apple: '/images/garunyaan-icon.png?v=2',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={inter.variable + ' ' + jakarta.variable}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{(' +
              applyAppearance.toString() +
              ")(JSON.parse(localStorage.getItem('gy.ui.'+(sessionStorage.getItem('gy.account')||'public'))||'{}'))}catch{}",
          }}
        />
      </head>
      <body className="min-h-screen font-sans antialiased">
        <PreferencesProvider>{children}</PreferencesProvider>
      </body>
    </html>
  );
}
