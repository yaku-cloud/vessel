import Link from 'next/link';
import { RippleLink } from '@/components/ui/RippleLink';
import { Wordmark } from '@/components/ui/Wordmark';
import { FluidCanvas } from '@/components/fluid/FluidCanvas';
import { heroPreset } from '@/components/fluid/fluid-presets';
import { products, slugs } from '@/lib/products';

/**
 * The footer ends in a full-bleed pool — a live, stirrable fluid surface
 * mounted and paused exactly like the heroes (IntersectionObserver +
 * visibilitychange in FluidCanvas). "Pour slowly." sits on it once, in
 * type-editorial (#28), with a glyph-halo shadow so it holds AA whether the
 * surface rests or is being stirred.
 */
export function Footer() {
  return (
    <footer className="w-full">
      <div className="mx-auto w-full max-w-6xl px-5 pb-10 pt-20 sm:px-8">
        <div className="hairline grid gap-10 pt-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Wordmark size="2.2rem" />
            <p className="type-body mt-3 text-paper-dim">
              Perfume house, bottled in Grasse, mixed in Lisbon.
            </p>
          </div>

          <nav aria-label="Collection">
            <p className="eyebrow mb-4">Collection</p>
            <ul className="flex flex-col gap-2">
              {slugs.map((slug) => (
                <li key={slug}>
                  <RippleLink
                    href={`/collection/${slug}`}
                    pour={products[slug].accent}
                    data-cursor="pour"
                    className="eyebrow hover:text-paper"
                  >
                    {products[slug].name}
                  </RippleLink>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="House">
            <p className="eyebrow mb-4">House</p>
            <ul className="eyebrow flex flex-col gap-2">
              <li>
                <Link href="/#atelier" data-cursor="pour" className="hover:text-paper">
                  Atelier
                </Link>
              </li>
              <li>
                <Link href="/#collection" data-cursor="pour" className="hover:text-paper">
                  The collection
                </Link>
              </li>
            </ul>
          </nav>

          <div className="type-micro text-paper-dim sm:col-span-2 lg:col-span-1">
            <p>Vessel Parfums · Est. 2024</p>
            <p className="mt-1">All three scents, one solver</p>
          </div>
        </div>
      </div>

      {/* The pool — full bleed, stirrable (no data-cursor, so the cursor
          resolves the raw canvas to its 'stir' state). */}
      <div className="section-fluid relative mt-8 h-[52vh] min-h-[340px] w-full overflow-hidden bg-ink">
        <FluidCanvas className="absolute inset-0" {...heroPreset} ambient />
        {/* The screenshot word: the sign-off at display scale, its baseline
            sunk below the pool's edge so the pool crops the descenders. */}
        <p
          className="pointer-events-none absolute bottom-0 left-0 z-10 translate-y-[14%] select-none whitespace-nowrap pl-3 font-display italic leading-[0.8] tracking-[-0.035em] text-paper sm:pl-6 lg:pl-10"
          style={{
            fontSize: 'clamp(5.5rem, 21vw, 22rem)',
            textShadow:
              '0 0 24px rgba(14,13,12,0.85), 0 0 70px rgba(14,13,12,0.6), 0 0 3px rgba(14,13,12,0.9)',
          }}
        >
          Pour slowly.
        </p>
        <p className="type-micro absolute right-5 top-6 z-10 text-paper-dim sm:right-8 lg:right-12">
          Stir the pool
        </p>
      </div>
    </footer>
  );
}
