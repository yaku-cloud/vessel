import type { Metadata, Viewport } from 'next';
import { Archivo, IBM_Plex_Mono, Instrument_Serif } from 'next/font/google';
import './globals.css';

import { CustomCursor } from '@/components/ui/CustomCursor';
import { HeaderBackdrop } from '@/components/ui/HeaderBackdrop';
import { SiteHeader } from '@/components/ui/SiteHeader';
import { ScrollProgress } from '@/components/ui/ScrollProgress';
import { Footer } from '@/components/sections/Footer';

const display = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-instrument-serif',
});

const sans = Archivo({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-archivo',
});

const mono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-plex-mono',
});

export const metadata: Metadata = {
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
