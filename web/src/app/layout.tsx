import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'GarunYaan — Hardware-Free Fleet & Vehicle Tracking',
  description: 'Live vehicle telemetry, road routes, and multi-tenant fleet management.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-950 text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}
