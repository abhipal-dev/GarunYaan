import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'GarunYaan — Phone-Based Vehicle & Fleet Tracking',
  description: 'Track vehicles and view trip routes using the driver phone without GPS hardware.',
  icons: {
    icon: '/images/garunyaan-icon.png',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
