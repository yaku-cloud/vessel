import { products } from '@/lib/products';

const rows = Object.values(products).map((p) => ({
  name: p.name,
  accent: p.accent,
  behaviour: p.behaviour,
  family: p.family,
}));

export function Manifesto() {
  return (
    <section
      id="manifesto"
      className="section-chapter mx-auto w-full max-w-6xl px-5 py-24 sm:px-8 lg:py-36"
    >
      {/* Phase-4.4 — the pool the hero drop splashes into, and the drop
          itself. Both are decorative (aria-hidden), driven by HomeMotion's
          ScrollTrigger scrub. z-[-1] keeps the pool behind the copy but
          above the section's ink background. */}
      <div
        aria-hidden="true"
        data-pool
        className="pointer-events-none absolute inset-x-0 top-0 z-[-1] h-[62%]"
        style={{
          background:
            'radial-gradient(ellipse 62% 78% at 50% 8%, rgba(99,41,56,0.34) 0%, rgba(99,41,56,0.12) 45%, transparent 72%)',
        }}
      />
      <span
        aria-hidden="true"
        data-drop
        className="pointer-events-none absolute left-1/2 top-0 z-[1] block size-[26px] -translate-x-1/2 rounded-full"
        style={{
          background:
            'radial-gradient(circle at 32% 28%, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.28) 34%, rgba(99,41,56,0.72) 68%, rgba(70,26,38,0.92) 100%)',
          boxShadow: '0 0 26px rgba(99,41,56,0.6), inset 0 -3px 6px rgba(0,0,0,0.35)',
        }}
      />
      <span
        aria-hidden="true"
        data-splash
        className="pointer-events-none absolute left-1/2 top-[46px] z-[1] block size-[12px] -translate-x-1/2 rounded-full border border-white/70"
      />
      <div className="chapter-pin" aria-hidden="true">
        <span className="chapter-pin-label">01 · House note</span>
      </div>
      <header className="chapter-head mb-10 pt-5" data-reveal>
        <p className="eyebrow">01 · House note</p>
      </header>
      <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-6" data-reveal>
          <h2 className="type-editorial">
            A fragrance is a liquid before it is a smell. We build for the way it{' '}
            <span className="italic">moves</span>, then bottle that.
          </h2>
        </div>

        <div
          className="flex flex-col gap-6 type-body text-paper-dim lg:col-span-6"
          data-cursor="read"
          data-reveal
        >
          <p>
            Most perfume sites sell you a photograph of somewhere you have never been. We would
            rather show you the substance: how long a scent takes to arrive, how long it holds a
            line, whether it settles or keeps pulling.
          </p>
          <p>
            Every page here runs the same fluid solver, tuned to one scent&apos;s behaviour.
            Still closes over the moment you stop moving. Amber drags. Undertow never quite
            finishes settling, which is exactly what it smells like on skin at hour four.
          </p>
          <ul className="hairline mt-2 flex flex-col">
            {rows.map((row) => (
              <li
                key={row.name}
                className="flex items-baseline gap-4 border-b border-paper/10 py-3 last:border-b-0"
              >
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ background: row.accent }}
                  aria-hidden="true"
                />
                <span className="font-display text-xl leading-none">{row.name}</span>
                <span className="eyebrow">{row.family}</span>
                <span className="ml-auto text-right type-body">{row.behaviour}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
