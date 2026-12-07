import type { Metadata } from 'next';
import '@fontsource/roboto/400.css';
import '@fontsource/roboto/500.css';
import '@fontsource/roboto/700.css';
import '@fontsource-variable/cabin';
import '@fontsource-variable/inter';
import '@fontsource-variable/plus-jakarta-sans';
import './globals.css';

export const metadata: Metadata = {
  title: 'GarunYaan — Connected Phone-Based Fleet Tracking',
  description:
    'Live vehicle tracking, trip routes, and multi-tenant fleet visibility using the driver phone without GPS hardware.',
  icons: {
    icon: '/images/garunyaan-icon.png',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-[#0B1633] font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
