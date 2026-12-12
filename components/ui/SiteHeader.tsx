'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { RippleLink } from '@/components/ui/RippleLink';
import { VesselCount } from '@/components/ui/VesselCount';
import { Wordmark } from '@/components/ui/Wordmark';
import { products, slugs } from '@/lib/products';

/**
 * The fixed header. Its own legibility is the point: a feathered ink veil
 * (CSS `.site-head::before`, no edge) sits behind the wordmark and the three
 * names at all times, so stirred fluid and sloshing bottles can never wash
 * them out; it firms into a hairline plate once the page scrolls.
 *
 * Nav: each name carries its scent's colour as a dot; the page you are on is
 * marked with a lit dot and a drawn rule, so the bar always says where you are.
 */
export function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="site-head pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-6 px-5 py-5 sm:px-8 lg:px-12">
      <Link
        href="/"
        data-cursor
        aria-label="Vessel — home"
        className="pointer-events-auto"
      >
        <Wordmark />
      </Link>
      <nav
        aria-label="Fragrances"
        className="pointer-events-auto flex items-center gap-1 sm:gap-2"
      >
        {slugs.map((slug) => {
          const current = pathname === `/collection/${slug}`;
          return (
            <RippleLink
              key={slug}
              href={`/collection/${slug}`}
              pour={products[slug].accent}
              data-cursor="pour"
              className={`site-nav-link${current ? ' is-current' : ''}`}
              style={{ '--dot': products[slug].accent } as React.CSSProperties}
            >
              <span aria-hidden="true" className="site-nav-dot" />
              {products[slug].name}
              {current ? <span className="sr-only"> (current page)</span> : null}
            </RippleLink>
          );
        })}
        <VesselCount />
      </nav>
    </header>
  );
}
