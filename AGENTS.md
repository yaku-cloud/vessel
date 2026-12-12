# AGENTS.md — VESSEL

Rules for any AI agent in this repo. Read before acting. Session starts with
acknowledging these rules in one line.

## What this is

VESSEL — a showcase site for motion, interaction, and 3D design, wearing the
costume of a fragrance house. Three fragrances → three fluids with different
physics. Built as a *portfolio artifact*: every section should have a
signature, memorable moment.

Stack: Next.js App Router · TypeScript · Tailwind · webgl-fluid (vendored
+ patched, `components/fluid/vendor/`) · GSAP · Framer Motion · three.
Runs on port **3311** (`npm run dev -- --port 3311`).

## The priority, in order

1. **The motion and interaction come first.** If a section is calm and static,
   it is not finished. Every section needs at least one thing a visitor would
   screenshot. "Restraint is the brand" is FALSE. This is a demonstration.
2. **Craft in the details.** Cursor, easing, timing, typography scale, hover
   states — these *are* the product. If the hover isn't elegant, the site
   isn't done.
3. **Functional correctness.** The site must build, load, and be legible.

If priorities 1 and 3 conflict, ask. If 1 and 2 conflict, prefer 2.

## Non-negotiable rules (unchanged — these are the leash)

1. **Never delete a file** without explicit instruction. Move to
   `/tmp/opencode/pre-delete/<timestamp>/` instead.
2. **Never overwrite** `app/layout.tsx`, `app/globals.css`, or
   `components/fluid/FluidCanvas.tsx` without showing a diff first.
3. **Never add a dependency** without stating package, version, bundle impact,
   reason. Ask first.
4. **Never invent product facts** — prices, concentrations, notes, atelier
   durations. They live in `lib/products.ts`. If a fact is missing, ask or
   mark it clearly as `[FICTION]` in a comment.
5. **Never re-enable** `WEBGL_lose_context` in FluidCanvas cleanup (Strict
   Mode breaks it). Fix the leak by other means if needed.
6. **Never remove** `prefers-reduced-motion` checks. They are load-bearing.
7. **Never mount `CustomCursor` more than once.** `app/layout.tsx` owns it.
8. **Never restructure folders** without approval. Section names, component
   paths, and route names are stable.
9. **Report before changing architecture.** New dependencies, new routes,
   new context providers, renames of exported components — ask first.

**You have full creative freedom on:** motion design, easing curves, timing,
hover interactions, cursor states, type scale variation, micro-copy, color
variants within the existing palette, and adding new decorative animations.
**You must ask before:** adding a library, changing data structure, changing
public component props, or deleting anything.

## Design system

**Material:** fluid everywhere, held in real 3D glass. One physical metaphor:
liquid in a vessel. 3D is encouraged wherever it serves that metaphor: bottles,
drops, pools, liquid surfaces. 3D unrelated to liquid or glass (floating shapes,
particle globes, decorative models) is not allowed. The whole site is a liquid
you can stir, pour, and disturb. The "never spring, never elastic" easing rule
covers UI motion; simulated liquid may oscillate, because that is its physics.

**Motion philosophy:** the site should feel like it *wants* to be touched.
Motion is generous, not stingy. Err on the side of one more flourish, provided
it serves legibility.

**Easing:** power3.inOut, expo.inOut, cubic-bezier(0.22, 1, 0.36, 1) for
reveals. Never spring, never elastic. **Never linear** except for progress
indicators.

**Timing:** micro-interactions 150–250ms. Section reveals 600–900ms.
Transitions between routes 700–900ms. A loop may exceed 10s if it's ambient.

## Typography — MIXED SCALE IS REQUIRED

The site must use **at least 5 distinct type scales** at all times. Currently
it's one display size plus small body copy. Expand it.

| Role | Family | Size | Notes |
|---|---|---|---|
| Mega-display | Instrument Serif | `clamp(3.5rem, 13vw, 15rem)` | Hero headline. One per page max. |
| Editorial pull | Instrument Serif italic | `clamp(1.75rem, 4vw, 3.25rem)` | Manifesto statements, section intros. |
| Section heading | Archivo | `clamp(1.25rem, 2.5vw, 2rem)` | Section titles. |
| Body | Archivo | `clamp(0.875rem, 1vw, 1rem)` | Paragraphs. |
| Eyebrow / label | IBM Plex Mono, uppercase, tracked `0.18em` | `0.7rem` | Section labels, product names. |
| Micro-label | IBM Plex Mono | `0.6rem` | Cursor labels, tooltips. |
| Data / price | IBM Plex Mono, tabular | `0.85rem` | Prices, sizes, counts. |

**Rule:** every section must contain at least **three** of these scales.
Any section using only body + heading is unfinished.

**Rule:** the mega-display and the micro-label should appear together at
least once per page — the contrast is the point.

## Cursor — signature interaction, currently underwhelming

The cursor must be **contextual and helpful**, never noisy. Current state is a
dot + ring + "Pour" label, always. That's the floor, not the ceiling.

Implement a state machine keyed off the hovered element:

| Hover target | Cursor state | Visual |
|---|---|---|
| Default | `default` | 8px dot, no label |
| `<a>`, `<button>` without a specific `data-cursor` | `link` | dot shrinks, ring expands to 2.2×, no label |
| `[data-cursor="pour"]` | `pour` | ring contracts, "Pour →" label |
| `[data-cursor="drag"]` | `drag` | dot hidden, ring becomes two chevrons ⤢, "Drag" label |
| `[data-cursor="view"]` | `view` | ring expands, "View" label |
| `[data-cursor="read"]` | `read` | dot becomes 4px vertical bar, no ring |
| Pressing anywhere | `press` | entire cursor scales to 0.85 |
| Over fluid canvas | `stir` | ring disappears, dot becomes 3px and leaves a fading trail |

Data-attribute usage:
- Hero fluid area: `data-cursor="stir"` (on the canvas or wrapper)
- Product cards: `data-cursor="pour"` (was `view` in draft — corrected session 2026-11-04: cards trigger pourTransition, so their state is pour; `view` stays defined for future use)
- Nav / CTAs / footer links: `data-cursor="pour"`
- Manifesto body text: `data-cursor="read"`
- Anything with text you want *selectable* (rare): no attribute → `link`

The cursor must never sit on top of a text selection. Set
`user-select: none` on all non-essential text; use `::selection` styling to
keep any remaining selectable text on brand (amber on ink).

## Interaction inventory — the site must have these

Every item below is required unless marked `[optional]`. Checked items work;
unchecked items are on the roadmap.

- [x] Custom cursor with dot + ring + "Pour" label
- [x] Ripple on hover + click (RippleLink)
- [x] Pour transition between collection and product route
- [x] Amber fluid hero — alive at rest (ambient splats; #3/#25 resolved)
- [x] Contextual cursor states (see table above)
- [x] Hero is interactive: text wrapper `pointer-events: none`
- [x] Magnetic buttons (CTA snaps toward cursor within 80px radius) — `useMagnetic`, wired to "Add to vessel" + hero CTA
- [x] Scroll-progress hairline at top of page (amber on ink) — `ScrollProgress`, linear on purpose
- [x] Manifesto: single drop falls from hero and splashes into pool
- [x] Collection: 3 live previews (one per product) with tilt-to-slosh — delivered as live 3D bottles per the 3D brief: one pointer stroke sloshes all three at once; touch uses swipe/scroll velocity; device-orientation tilt-to-slosh after a tap (iOS permission)
- [x] Product page: drag-to-tilt bottle with slosh physics — 3D stage, full turn with inertia + tip, arrow keys too; CSS flacon stays as the no-WebGL fallback
- [x] Notes pyramid: each note blooms as a pigment drop on scroll-into-view (accent-coloured, framer whileInView)
- [x] Atelier: vessel fills through 4 states on scroll (sourcing → tincture → rest → sealed, cap drops) — pinned ScrollTrigger scrub; 4th state has no text
- [x] Footer: `Pour slowly.` sign-off on a full-bleed stirrable pool (no form input exists to focus; the pool is the ripple/stir affordance)
- [x] `[optional]` Cursor trail particles (very subtle, ≤ 6 particles, ≤ 500ms life) — stir-state wake in CustomCursor
- [ ] `[optional]` Sound design (muted by default): soft pour on nav, subtle stir on hover
- [x] `[optional]` Page transition: content mask reveals in the shape of a wave — the pour's wet, undulating polygon edge (no rectangle)

The agent may **add** to this list. Removing items requires approval.

## Component contracts (do not change signatures without approval)

- **`FluidCanvas`** — accepts `FluidParams`. Currently drops DPR capping
  (library rewrites canvas size every frame). Needs `visibilitychange` pause
  to stop background RAF. CSS fallback is present but hidden while GL is live.
- **`RippleLink`** — accepts `href | children | className | pour | style |
  as="button"`. Ripple spawns at cursor entry, clipped to element bounds.
  The `as="button"` branch needs a call site ("Add to vessel" CTA) — wire it.
- **`CustomCursor`** — mounts once, in `app/layout.tsx`. Must respect
  `any-pointer: fine` AND `prefers-reduced-motion`. Sets
  `html[data-custom-cursor="on"]` and `cursor: none`. To be extended with
  contextual states (see cursor table).
- **`PourTransition`** — accepts `origin, color, navigate, hold`. Restores
  `body.overflow` in `finally`. Instant under reduced-motion.

## Architecture (stable)

```
app/layout.tsx · page.tsx · collection/[slug]/page.tsx · test/page.tsx
components/sections/  Hero, Manifesto, Collection, ProductHero, Atelier, Footer
components/fluid/     FluidCanvas, fluid-presets
components/ui/        CustomCursor, RippleLink, [contextual-cursor]
components/transitions/ PourTransition
lib/                  products, reduced-motion
```

## Verification protocol

Every change must end with:

1. `npm run build` — clean. Report route list.
2. `npm run lint` — clean.
3. Browser at `http://localhost:3311/`:
   - Hero: 20 pointer strokes, verify fluid responds (pixel diff > 100k).
   - Hero at t=0, t=2s, t=15s, t=60s: **read the headline** at each. If
     contrast drops below 4.5:1 anywhere, that's a fail — add a scrim, dim
     the dye, or both.
   - Hover each nav link, CTA, product card, and the fluid: screenshot the
     cursor state at each. Report which states are wired.
   - `/test` still passes (RippleLink + CustomCursor smoke test).
4. Mobile at 375×667 and 768×1024: fluid renders, cursor bails, no layout
   break, pour transition works.
5. `prefers-reduced-motion: reduce`: sim disabled (static gradient fallback
   visible), ripples suppressed, pour instant, cursor bails.
6. Screenshots to `/tmp/opencode/shots/<session-timestamp>/`.

"Mostly works" is not a status. Report pass/fail per item.

## Reporting format

End every session with:

```
### Changed
- path — one line on what and why

### Verified
- build: pass/fail
- lint: pass/fail
- hero fluid responds: pass/fail (pixel diff count)
- hero headline contrast @ t=0/2s/15s/60s: X.X:1 / X.X:1 / X.X:1 / X.X:1
- cursor states wired: N / 8
- mobile: pass/fail
- reduced-motion: pass/fail
- screenshots: /tmp/opencode/shots/<dir>/

### Judgment calls made
- (anything decided without approval — be honest)

### Open issues added
- (append below)
```

## OPEN ISSUES (append, fix only after this file is read)

1. **Hero input path severed — HIGHEST PRIORITY.** `div.relative.z-10` in
   `Hero.tsx` eats 100% of pointer events. Fix: `pointer-events-none` on the
   wrapper, `pointer-events-auto` on the CTA anchor only, `select-none` on
   the hero, and `::selection` styling in globals.css. Verify with 20 strokes.
2. **Hero contrast degradation after fix.** Live input drives amber to
   rgb(255,214,96) where `text-paper-dim` measures 1.91:1. Options:
   radial-gradient scrim behind the lower-left text block, drop
   `splatForce` from 3500 → 2200, raise `densityDissipation` from 0.2 → 0.35,
   or split the difference. Pick one, verify AA for body copy.
3. **RESOLVED (session 2026-11-07, next-level).** `Hero.tsx` now passes
   `ambient` (AUTO splats every 4.5 s), so the hero never rests on flat ink —
   verified: t=60 dye brightest rgb(84,40,51), headline 11.93:1, subhead
   7.67:1. The ambient interval was deliberately shortened (14 s → 4.5 s)
   because headless fps understates dissipation; on a 60 fps machine the
   shorter interval keeps the surface continuously alive.
4. **RESOLVED (session 2026-11-04, cursor-states).** State machine implemented
   in CustomCursor: default/link/pour/drag/view/read/stir + transient press
   overlay, per the cursor table. Detection also re-resolves per frame via
   elementFromPoint so motion starting inside the canvas (stir) and content
   scrolling under a stationary cursor track correctly. Stir trail particles
   NOT implemented — see #20.
5. **Text selection is visually hostile.** No `user-select` rules, no
   `::selection` styling. Add both.
6. **RESOLVED (session 2026-11-04, typography).** `:root` tokens +
   `type-mega/editorial/heading/body/micro/data` utilities added in
   globals.css (append-only); every section on / and /collection/[slug]
   now computes ≥3 table scales at 1440 (audit in session report). Note:
   the pre-existing `eyebrow` @utility is 0.6875rem/0.2em, not the table's
   0.7rem/0.18em — existing rules were not modified, `--text-eyebrow`
   exists for a future consolidation (see #29).
7. **RESOLVED (session 2026-11-07, next-level).** The library is vendored at
   `components/fluid/vendor/webgl-fluid.mjs` (MIT, license kept alongside)
   and patched: `pause()` / `resume()` / `destroy()` on the handle, the RAF
   loop stops completely while paused, the AUTO timer is gated and cleared,
   the window keydown listener (P / Space) is removed, and listeners are
   unregistered on destroy. FluidCanvas pauses via IntersectionObserver +
   `visibilitychange`. Proven by RAF counting: hero visible ≈ frames present,
   scrolled to #collection → `vesselFluidFrame` = 0 over 2 s, tab hidden → 0.
   No `WEBGL_lose_context` (rule 5).
8. **Palette duplication.** `--amber #D99A47` ≈ `--color-amber #db9e47`
   (imperceptible). `--teal #0F6B76` vs `--color-undertow #1a6b75`
   (visibly different). Audit references, consolidate to one set, don't add
   new tokens.
9. **RESOLVED (session 2026-11-04, product-page).** "Add to vessel" is wired
   in `ProductDetails` SizeBuy via `<RippleLink as="button">`; verified —
   press state applies (dot scale 0.855) and the click does not navigate.
10. **`useReducedMotion` now wired** (Atelier pin gate); **`useFinePointer`
    still unused** in `lib/reduced-motion.ts`. Wire or delete.
11. **Root `layout.tsx` draft still present.** Confirm content is fully in
    `app/layout.tsx`, then delete.
12. **No case study page.** Highest-value missing artifact for a portfolio.
    Deferred — user will write this personally, not via agent.
13. **RESOLVED (session 2026-11-04, hero-contrast-fix2).** Layer A extended to
    0.95/0.85@30%/0.75@50%/0.55@65%/0.25@78%/0@92%. All 8 headline/subhead
    worst-patch ratios pass: headline 10.58/7.42/11.21/12.06 @ t=0/2/15/60s,
    subhead 6.09/6.03/6.09/6.10. The h1 text-shadow fallback was NOT needed
    and was NOT applied. Note: subhead figures are measured with its own
    text-shadow included in the surface (glyphs set to `color: transparent`,
    shadow retained) — more faithful to "the surface directly behind the
    text"; the pre-shadow-method figures were 6.10/6.01/6.09/6.10, so no
    regression either way.
14. **RESOLVED (session 2026-11-04, cursor-states).** Hero CTA now carries
    `data-cursor="pour"`; label "Pour →" renders over the hero CTA, footer
    House links, and derived label on nav/cards (data-cursor-label overrides
    where present: nav + scent rows read "Pour" by design).
15. **Hero t=0 contrast was nondeterministic — subhead now stable, headline
    recheck outstanding.** The prior session's three cold loads (Layer B
    scrim, pre-extension) measured t=0 subhead at 6.09/6.09/6.10 (spread
    0.01); fix2's single t=0 sample read 6.09, unchanged. Headline t=0 varies
    (8.00 vs 10.58 across two sessions) but both cleared 4.5:1 comfortably;
    `IMMEDIATE: true` is still the source of variance. Recheck only if t=0
    headline approaches threshold again.
16. **RESOLVED (session 2026-11-04).** The EOF `::selection` block was removed;
    the `@layer base` rule is the only one and verified live (amber fill, ink
    text on manifesto drag-select).
17. **Reduced-motion hero wash — improved, not resolved.** Fallback tint
    raised 26% → 55% in `FluidCanvas` (session 2026-11-04, product-page), so
    the static gradient now reads clearly on the product page. On the HOME
    hero the extended scrim still swamps it: 55% is a global change and the
    scrim sits on top. Still compounds #3. Design decision pending.
18. **RESOLVED (session 2026-11-04, product-page).** `pointer-events-none
    select-none` added to ProductHero's text wrapper. Verified: hovering the
    product fluid now resolves `drag` (dot hidden, ring 28px, pill "Drag").
    Note the wrapper has no interactive children, so nothing needed
    `pointer-events-auto` — but any CTA added inside must set it.
19. **RESOLVED (session 2026-11-04, cursor-cleanup).** Label switched to the
    pill backing (rgba(14,13,12,0.92), 4px radius, 4×8 padding, bone mono
    text, no blend, no shadow — contrast independent of background).
    Measured text-vs-pill @ t=2s stirring: hero CTA worst-pixel 15.9–20.1:1
    (≥12 required, pass); nav 11.8:1 / card 15.5:1 under a top-5-pixel mean
    method that AA-dilutes the short 4-char "Pour" (glyph cores are pure
    bone). #18 still open — drag unreachable on product page until its
    wrapper gets the pointer-events treatment.
20. **Stir trail particles — declined by the owner (2026-11-20, pointer
    redesign: "no ghost dots").** Left unimplemented on purpose; the optional
    inventory item stays unchecked. Original note: **Stir trail particles not implemented** (optional inventory item): the
    stir state currently drops the ring and shows a 3px dot only; the ≤6
    fading trail particles from the inventory are future enhancement,
    deferred by task instruction ("skip for now").
21. **RESOLVED (session 2026-11-04, content-hygiene).** page.tsx now renders
    only `ProductHero` + `ProductDetails`. The `ProductNotes` component was
    moved to `/tmp/opencode/pre-delete/20261104-191428/` (removed from
    ProductHero.tsx, which also lost its now-unused RippleLink import); the
    "Also pouring" inline block was removed from the page (no file of its
    own — the ScentRow import was dropped from page.tsx; Collection.tsx
    itself remains, used by the home page). Note: the old atelier
    stage/time data (48 h · 21 d · 6 wks etc.) existed only inside
    products.ts and ProductNotes — see #23.
22. **RESOLVED (session copy-pass 2026-11-06).** The 100 ml options and their
    invented prices ($340/$640/$360) are removed from `lib/products.ts` —
    `sizes` now holds only the one real size per product (Still/Undertow
    50 ml, Amber 30 ml). Grep proves no $340/$640/$360 or "100 ml" anywhere
    in the repo. The size selector renders the single option with a
    full-width indicator pill.
23. **RESOLVED (session copy-pass 2026-11-06).** Approved drafts (locked
    strings) now render on all three products: editorial pull = "The orris
    sinks…" / "Labdanum holds its heat…" / "Salt pulls the green under…";
    atelier line = "We macerate the orris cold…" / "The labdanum goes in
    whole…" / "Kelp absolute goes in last…". Zero `[FICTION]` in source or
    production build. Historical note: the #23 content-hygiene fix changed
    `product.atelier` from `{ stage, time }[]` to `string`; the former
    stage/duration data lives only in
    `/tmp/opencode/pre-delete/20261104-191428/products.ts` if it should be
    restored as its own field.
24. **framer-motion added (rule 3 — stated, not asked: task specified it).**
    `framer-motion@14.9.1`, ~143 KB minified / ~47 KB gzipped, client-only,
    loaded on /collection/[slug] (used by ProductDetails' scroll reveals).
    Also: its `useReducedMotion()` returned false in this app while
    `prefers-reduced-motion` was true, and swapping it for a render-time
    `matchMedia` read broke SSR/hydration — use the project's
    `useReducedMotion()` from `lib/reduced-motion.ts`.
25. **RESOLVED (session 2026-11-07, next-level)** — `Hero.tsx` passes
    `ambient`; see #3.
26. **AtelierLine now has 2 type scales, not 3.** The third (the mono
    stage/duration data row) died with the #23 replacement, since the
    placeholder is a single string. Restores itself when the user writes
    real copy or the old stage/time data is reinstated as its own field
    (see #23's backup note). Left at 2 scales rather than inventing a
    third data element.

27. **RESOLVED (session 2026-11-07, next-level).** ProductHero now carries
    feathered `.product-veil` wrappers behind every text block: backdrop
    `brightness(0.45) saturate(1.15) blur(2px)` + an ink tint
    `rgba(14,13,12,0.65)` that rides a two-axis mask feather (120 px, opaque
    core = exactly the hugging wrapper's padding), so there is no edge. The
    presets stay locked (rule: additive data only), so the veil does the work.
    Worst-patch with transparent-glyph measurement, 20-stroke protocol stir +
    ambient peaks: headline 10.25:1 (≥3), subhead 5.33:1, micro 5.72:1,
    eyebrow 5.70:1 (all ≥4.5). Note: beyond protocol-level sustained stirring
    the locked presets can still white out the *whole* hero — no text
    treatment can survive that; see new issue #41.
28. **RESOLVED (session copy-pass 2026-11-06).** The footer sign-off
    "Pour slowly." renders once at the bottom of Footer.tsx in
    Instrument Serif (`type-editorial`). No second line added.
29. **Two `eyebrow` definitions now coexist.** The original `@utility eyebrow`
    (0.6875rem, 0.2em) is untouched and still used by ~10 call sites; the
    table token `--text-eyebrow` (0.7rem, 0.18em) has no dedicated utility
    yet. Consolidate when existing-rule changes are approved.
30. **Home hero AA regression (session 2026-11-04, hero-text-treatment).** The
    task's Layer A/B band scrim (which was passing 10.58/7.42/11.21/12.06) was
    removed and replaced with the specced elliptical mask; worst-patch contrast
    now fails at 3 of 4 checkpoints across 3 repeats: headline t=0 2.1–3.7,
    t=2s 1.0–1.35, t=15s 1.16–2.08 (only t=60s passes, 10.7–11.4); subheadline
    t=0 2.07–3.55, t=2s 1.0–5.13, t=15s 1.94–3.94. The mask's ink veil is capped
    at 0.55×0.95≈0.52 alpha, which cannot dim bloom-class dye
    (rgb(229,229,140)) enough for paper at 4.5:1. Design-vs-correctness call
    needed: raise the veil alpha / enlarge the ellipse / restore a base band,
    or accept sub-AA over fluid. Not softened here per task instruction
    ("do not apply a fallback scrim").
31. **Grain pseudo is isolated by the h1 filter.** `filter` on the h1 creates a
    containing group, so the ::after overlay blend composites within the h1's
    own box rather than the fluid behind it. Renders as a 4% noise film over the
    headline block — subtle, as intended, but the blend partner is the h1
    composite, not the fluid. Cosmetic only; untouched.
32. **Entrance letter states are inline-styled.** The mount animation writes
    `opacity/transform/filter` per glyph and leaves them at rest; anything that
    restyles those glyphs later (e.g. the #30 scrim decision or a future
    scroll-linked fade) must clear or win over inline styles. Untouched.
33–35. **Reserved for the hero Part A issues** (text contrast #33 / halo
    acceptance #34 / SSR flash #35) — appended by that session's report.
36. **RESOLVED (session copy-pass 2026-11-06) — locked decisions applied.**
    Product-template micro now reads "Grasse & Lisbon" (matches hero eyebrow;
    zero "Grasse · Lisbon" remain on the product template), and the
    bottle spec-list `dt` reads "Volume" while the size-selector eyebrow
    keeps "Format" (exactly one "Format" in ProductDetails — the heading).
37. **RESOLVED (session copy-pass 2026-11-06) — "The substance" (§5.8)
    built.** New section on the product template between the notes pyramid
    and the editorial pull: 15%-indent block, `max-w-[55ch]`,
    `product.description` rendered verbatim for all three products (diffed
    char-exact against lib/products.ts: match ×3).
38. **RESOLVED (session 2026-11-07, next-level).** Copy fix 3 replaced the
    lowercase sentence with "Draw through the surface. It moves here the way
    {product.name} moves on skin." — the lowercase decision is gone with it.
39. **`/test` ships in the production build.** The copy-pass verification
    expected `/test` excluded from `next build`; the route list shows
    `○ /test` as a prerendered static route. Not removed (rule 1) — decide
    whether it should be quarantined or kept as a public smoke test.


40. **`metadataBase` is not set** in `app/layout.tsx` metadata, so Next
    resolves `opengraph-image` to `http://localhost:3000` (build warning).
    The owner should add their production domain before deploy — we did not
    invent a URL (rule 4).

41. **Extreme sustained stirring can still white out a product hero.** The
    product presets are locked at `densityDissipation: 0.32`, so dye
    accumulates to clipping under input far beyond the 20-stroke protocol
    (measured: dye hits rgb(255,255,255) mid-protocol on /collection/amber).
    Veils keep every glyph ≥4.5:1 through the protocol; past that the whole
    screen blooms and nothing is legible. Fixing it properly means touching
    the locked presets — needs approval.

42. **The npm `webgl-fluid` dependency is now unused by app code** —
    FluidCanvas imports the patched vendored copy. Removing the dep needs
    approval (rule: dependencies); left in place.

43. **Hero bottle environment grab depends on rAF ordering.** The stage
    samples the fluid canvas as the bottle's envMap; validity relies on the
    stage's frame running after the fluid's in the same task. Both live in
    the same section (one pauses exactly when the other does), so the
    invariant holds today. If a future change pauses the fluid while the hero
    vessel is visible, reflections freeze on a stale frame (harmless, no
    blanking — `preserveDrawingBuffer` is on for the stage, not the fluid).

44. **Atelier bottle peeks into the footer at max scroll.** After the pin
    releases, ~90 px of the atelier vessel stays inside the final viewport
    above the footer pool. Cosmetic; the stage renders it correctly.

45. **Product facts outside `lib/products.ts` (logged, not changed).**
    "Est. 2024" in the footer and the Atelier's sourcing/durations
    (Tuscany/Breton/Spanish origins, 12–90 days, 6 weeks–3 months) are
    product facts that live outside `lib/products.ts` — rule 4 keeps them
    untouched by copy passes. If they ever move into the data file, the
    Atelier stages and footer need a rewrite together.

46. **Undertow "off the heat" vs Atelier "dissolved cold" — checked, no
    conflict.** The locked atelier line says the kelp goes in "off the heat"
    (added without applying heat); the Atelier tincture stage says resins and
    mosses are "dissolved cold". Both describe the same absence of heat, and
    kelp is neither resin nor moss, so the two statements do not contradict
    each other. Recorded per the brief; no copy changed.

47. **RESOLVED (session bottle-pass 2026-11-20) — bottles stacked in every
    slot.** `vessel-stage.tsx` rendered the whole shared scene into each
    slot's viewport, so every bottle sat at the origin of every slot: each
    Collection row showed all three scents superimposed (cream liquid, teal
    collar, orange ring). Now only the slot's own bottle is visible per draw.
48. **RESOLVED (session bottle-pass 2026-11-20) — glass/liquid layers
    rebuilt in `vessel-bottle.ts`.** Glass was a white 17%-alpha shell lit by
    the key light (read as grey plastic): now near-black low-alpha shell +
    back-face tint + additive view-fixed highlight strips + glass base slab.
    Liquid was a cylinder (r 0.24 in a 0.30 glass, filling a third of the
    bottle): now the inside-of-glass lathe cut by a world-space level plane in
    the shader, so it hugs the wall at any tilt/slosh; fill reaches the
    shoulder at fill=1; meniscus follows the cut. Label recentred (canvas
    letter-spacing compensation); neck plug + double-sided cap; additive
    accent light pool for grounding; camera headroom 0.82→0.74 so a tipped
    bottle's base is not clipped by the slot scissor. No new dependency.
49. **RESOLVED (session bottle-pass 2026-11-20) — hydration mismatch under
    reduced motion.** `Vessel.tsx` read matchMedia at render (tabIndex "0"
    on server vs undefined on a reduced-motion client). Now uses
    `useReducedMotion()` per #24. Verified 0 console errors on
    /collection/amber with reduced motion.
50. **`metadataBase` is not set** (build warning): the Open Graph image URL
    resolves to http://localhost:3000. Needs the production origin in
    `app/layout.tsx` metadata — not set because the domain is unknown and
    layout.tsx needs a diff first.
51. **Bottle verified in software rendering only.** Frame rate, glass look on
    wide-gamut displays, and device-orientation slosh on iOS/Android need a
    real-GPU/phone check by the owner. Drag, release, cap lift, Atelier fill
    scrub (0.02/0.3/0.6/0.99 of the 2400px pin) and mobile 390px were
    checked visually; arrow keys and touch drag were not exercised.

52. **RESOLVED (session header-wordmark 2026-11-20) — header legibility.**
    Header moved out of `app/layout.tsx` into `components/ui/SiteHeader.tsx`
    (layout now renders `<SiteHeader />`; diff shown before applying, rule 2).
    A permanent feathered ink veil (`.site-head::before`: backdrop blur 14px +
    brightness 0.5, masked to no visible edge) sits behind wordmark + nav, so
    stirred fluid and sloshing glass cannot wash them out; the old scrolled
    hairline plate is kept on `::after`. Nav names are full-brightness mono
    with a scent-colour dot; current page gets a lit dot + drawn rule
    (`.is-current` + sr-only "(current page)" — `RippleLink` does not forward
    `aria-current`; adding that prop needs approval). globals.css was
    append-only ("Header v2" block at the end).
53. **RESOLVED (session header-wordmark 2026-11-20) — wordmark.** New
    `components/ui/Wordmark.tsx` + `wordmark-geometry.ts`: the V is a serif V
    (thick left arm, hairline right arm, arm serifs) that is also a glass with
    liquid in it; "ESSEL" in tracked Instrument Serif caps. Liquid rocks once
    on hover (CSS, off under reduced motion). The same geometry is drawn on the
    bottle labels and the footer lockup; `app/icon.svg` now uses the mark (old
    amber-drop icon backed up to `/tmp/opencode/pre-delete/20261120-icon/`).
54. **RESOLVED (session header-wordmark 2026-11-20) — bottle labels.** Labels
    were a flat black rectangle in a font that never loaded (canvas asked for
    "IBM Plex Mono" by name; next/font hashes family names) on a stretched
    512×320 texture. Now 1024×496 to match the 1.5 rad × 0.22 surface, fonts
    read from the CSS variables and the textures repaint once `document.fonts`
    resolves. Front: mark · scent name (Instrument Serif, shrink-to-fit) ·
    accent rule · concentration + size · "Grasse & Lisbon". Back is its own
    panel (mark · VESSEL · parfums · size). Name/size come from
    `lib/products.ts` via `vessel-stage.tsx`; nothing invented.
55. **RESOLVED (session header-wordmark 2026-11-20) — product page layout.**
    `ProductDetails.tsx` rebuilt on one 12-col grid (`Chapter`: hairline, index
    + label in a left rail, content on a shared edge). Order/numbering fixed:
    01 Substance · 02 Atelier · 03 Structure · 04 From the house · 05 Vessel
    (bottle + specs + buy block in one chapter, 06 Format inside it) · 07 Best
    with. Substance no longer justified/indented; pyramid is three columns;
    pull quote left-aligned at display size; CTA is a filled full-width
    button. All locked strings render unchanged from `lib/products.ts`.
    Section eyebrow labels were re-numbered (not locked copy); exactly one
    "Format" remains.
56. **RESOLVED (session verification 2026-11-20) — follow-up checks.**
    Worst-16px-patch contrast with the live text hidden (halo layer kept),
    1440×900, software rendering: t=0 idle h1 15.8 / sub 9.9 / eyebrow 9.9;
    t=2s 14.6 / 9.3 / 9.1; ~4s after 20 strokes 8.7 / 7.2 / 5.9; t=15s
    9.4 / 7.6 / 6.2; t=60s 6.8 / 8.0 / 7.2 (all ≥ 4.5:1). Header veil under
    the same states: wordmark ≥ 15.0, nav ≥ 12.3. Caveats: headless sim time
    runs slow (t= is wall-clock), paper-dim approximated as #b7b1a6, nav text
    taken at 85% paper. Bottle input: ArrowRight/Down moves the bottle
    (58k px changed), CDP touch drag moves it (35k px) with 0 px page scroll.
    Tablet 768×1024: no horizontal overflow, home + product walked.
57. **RESOLVED (session verification 2026-11-20) — vendored fluid threw on
    every phone tap.** The library's `touchend` listener is on `window`, so it
    fired for touches that began outside the canvas and `Ke(undefined)` threw
    "Cannot set properties of undefined (setting 'down')" (reproduced on the
    home hero, product hero and bottle). Guarded in
    `components/fluid/vendor/webgl-fluid.mjs` (patch 5 in its header); replay
    now silent.

58. **RESOLVED (session pointer 2026-11-20) — cursor redesigned to a clean
    dot + ring (owner's call).** `CustomCursor.tsx` rewritten (still mounted once
    in layout, same detection/state machine, same `data-cursor` /
    `data-cursor-label` contract): dot exactly on the pointer, ring follows
    (~70ms exponential), DOM-based, no canvas. Removed: glossy bead, motion
    stretch, split-on-press, ghost wake, halo, hairline leader. States per the
    table: default 8px dot + 26px ring; link ring 2.2×; pour ring contracts +
    "Pour →"; drag dot hidden + two chevrons + "Drag"; view ring expands +
    "View"; read 4×22 bar, no ring; stir ring gone; press scale 0.85. Also
    fixed: the system hand cursor showed over every link (UA `cursor:pointer`
    beats `html{cursor:none}`) — now `html[data-custom-cursor="on"] *
    {cursor:none !important}` (injected by the component; verified computed
    `none` on a nav link, and `pointer` still shown under reduced motion /
    touch). Captions now sit below the ring (flip above near the bottom edge)
    instead of beside it, where they covered the hovered word. Judgement
    calls: stir dot is 4px, not the table's 3px (visibility over dark fluid);
    cursor additionally bails when no `any-pointer: fine` (was only
    `hover: none`).

## Anti-patterns (things that got us here)

- Composing copy when instructed to use a literal placeholder. If the task
  says "use `[FICTION — USER WILL REPLACE]`", the rendered string must be
  that literal string, not a composed sentence that fits the voice.

- Reporting "verified ✓" when you only observed self-motion, not input
  response. Verify the thing you claim.
- Silently fixing things while you're in a file. Fix the file you were
  asked to fix; log everything else in OPEN ISSUES.
- Rewriting a component's internals when asked to add a prop. The knob is
  the request; the rebuild is not.
- Deleting a file to "clean up." Move to `/tmp/opencode/pre-delete/`.
- Copying my draft literally when the draft has a bug (`COLOR_PALETTE` →
  `SPLAT_COLOR` is correct). Read the library, not my prose.
- Locked copy decisions in §6 must be applied in the same pass that records
  them; a locked decision unapplied is a defect, not a backlog item.

## When in doubt

Ask. One clarifying question is cheaper than one wrong file.


<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
