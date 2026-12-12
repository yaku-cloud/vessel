import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';

import { CustomCursor } from '@/components/ui/CustomCursor';
import { HeaderBackdrop } from '@/components/ui/HeaderBackdrop';
import { SiteHeader } from '@/components/ui/SiteHeader';
import { ScrollProgress } from '@/components/ui/ScrollProgress';
import { Footer } from '@/components/sections/Footer';

// Self-hosted (OFL, files in app/fonts) so the build never depends on Google Fonts.
const display = localFont({
  src: [
    { path: './fonts/instrument-serif-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './fonts/instrument-serif-latin-400-italic.woff2', weight: '400', style: 'italic' },
  ],
  variable: '--font-instrument-serif',
});

const sans = localFont({
  src: [
    { path: './fonts/archivo-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './fonts/archivo-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: './fonts/archivo-latin-600-normal.woff2', weight: '600', style: 'normal' },
  ],
  variable: '--font-archivo',
});

const mono = localFont({
  src: [
    { path: './fonts/ibm-plex-mono-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './fonts/ibm-plex-mono-latin-500-normal.woff2', weight: '500', style: 'normal' },
  ],
  variable: '--font-plex-mono',
});

export const metadata: Metadata = {
  // Production origin for Open Graph URLs; set NEXT_PUBLIC_SITE_URL when deploying.
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3311'),
  title: {
    default: 'Vessel — Scent, made visible',
    template: '%s — Vessel',
  },
  description:
    'Three fragrances from the house of Vessel, each bottled at its own viscosity. Stir the surface and watch how it settles.',
};

export const viewport: Viewport = {
  themeColor: '#0E0D0C',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body className="bg-ink font-sans antialiased">
        <CustomCursor />
        <HeaderBackdrop />
        <ScrollProgress />

        <SiteHeader />

        {children}

        <Footer />
      </body>
    </html>
  );
}
