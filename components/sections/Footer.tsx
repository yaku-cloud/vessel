import Link from 'next/link';
import { RippleLink } from '@/components/ui/RippleLink';
import { Wordmark } from '@/components/ui/Wordmark';
import { FluidCanvas } from '@/components/fluid/FluidCanvas';
import { heroPreset } from '@/components/fluid/fluid-presets';
import { products, slugs } from '@/lib/products';
import { STUDIO } from '@/lib/credit';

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

          <div className="type-micro leading-[1.7] text-paper-dim sm:col-span-2 lg:col-span-1">
            <p>A fictional fragrance house. All three scents, one solver.</p>
            <a
              href={STUDIO.url}
              target="_blank"
              rel="noopener"
              data-cursor="pour"
              data-cursor-label="Visit"
              className="mt-4 block text-paper transition-opacity duration-200 hover:opacity-80"
            >
              Designed and built by {STUDIO.name}. Want one like it? ↗
            </a>
          </div>
        </div>
      </div>

      {/* The pool — full bleed, stirrable (no data-cursor, so the cursor
          resolves the raw canvas to its 'stir' state). */}
      <div className="section-fluid relative mt-8 flex min-h-[46vh] w-full flex-col justify-between overflow-hidden bg-ink">
        <FluidCanvas className="absolute inset-0" {...heroPreset} ambient />
        <p className="type-micro relative z-10 self-end px-5 pt-6 text-paper-dim sm:px-8 lg:px-12">
          Stir the pool
        </p>
        {/* The screenshot word: the sign-off at display scale, sized to the
            viewport width so it spans the pool on every screen, fully visible
            (descenders included) and sitting on the page gutter. */}
        <p
          className="pointer-events-none relative z-10 select-none whitespace-nowrap px-5 pb-[3vw] pt-10 font-display italic leading-[0.95] tracking-[-0.035em] text-paper sm:px-8 lg:px-12"
          style={{
            fontSize: 'clamp(3.5rem, 19.5vw, 40rem)',
            textShadow:
              '0 0 24px rgba(14,13,12,0.85), 0 0 70px rgba(14,13,12,0.6), 0 0 3px rgba(14,13,12,0.9)',
          }}
        >
          Pour slowly.
        </p>
      </div>
    </footer>
  );
}
