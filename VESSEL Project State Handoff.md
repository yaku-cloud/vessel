# VESSEL — Project State Handoff

Paste this as the first message of the next session, or save as `PROJECT.md` at repo root. Everything below is current as of the last agent report (typography pass PASS with two contrast fails).

---

## 1 · What the project is

**VESSEL** — a fictional fragrance house built as a *portfolio showcase* for motion design, interaction, and 3D. Not a real product site. Every section is meant to demonstrate a specific design capability.

- **Name**: VESSEL
- **Tagline**: "Scent, made visible."
- **Concept**: Three fragrances → three fluids with different physics (viscosity, dissipation, turbulence). The interface is the material.
- **Purpose**: Design portfolio piece. Recruiters and design leads are the audience. A case study page will accompany it.

---

## 2 · Brand & design system

| Element | Value |
|---|---|
| Ink (bg) | `#0E0D0C` |
| Bone (fg) | `#F4F0EA` |
| Amber | `#D99A47` |
| Teal (undertow) | `#1A6B75` (there is a legacy `--color-undertow #1a6b75` variant — see issue #8/#29) |
| Stone | `#B8C4CE` |
| Display font | Instrument Serif |
| Body font | Archivo |
| Mono / labels | IBM Plex Mono |
| Easing | `cubic-bezier(0.22, 1, 0.36, 1)`, `power3.inOut`, `expo.inOut`. Never spring, never elastic. |
| Motion philosophy | One material. Fluid everywhere. Motion as explanation. Restraint is the brand — but this is a *showcase*, so lean generous, not stingy. |

**Type scale** (must appear ≥3 distinct scales per section):

| Role | Size | Tracking | LH |
|---|---|---|---|
| mega | `clamp(3.5rem, 13vw, 15rem)` | -0.03em | 0.84 |
| editorial | `clamp(1.75rem, 4vw, 3.25rem)` italic | -0.02em | 1.1 |
| heading | `clamp(1.25rem, 2.5vw, 2rem)` | -0.01em | 1.2 |
| body | `clamp(0.875rem, 1vw, 1rem)` | 0 | 1.55 |
| eyebrow | 0.7rem mono uppercase | 0.18em | 1 |
| micro | 0.6rem mono uppercase | 0.18em | 1 |
| data | 0.85rem mono tabular | 0.05em | 1.2 |

Tokens live in `app/globals.css` as `--text-*` custom properties + `@utility type-*` classes. **Two eyebrow definitions currently coexist** (0.6875/0.2em legacy vs 0.7/0.18em token) — issue #29, needs consolidation.

---

## 3 · Tech stack

- **Next.js App Router** (v16), TypeScript, Tailwind
- **webgl-fluid** (Pavel Dobryakov port) for all fluid sims
- **Framer Motion** (~143KB, added for notes stagger — `useReducedMotion()` is broken, use `lib/reduced-motion.ts` instead, issue #24)
- **GSAP** + ScrollTrigger available, used for PourTransition
- **Instrument Serif / Archivo / IBM Plex Mono** via `next/font`
- Dev server runs on **port 3311** (`npm run dev -- --port 3311`)

---

## 4 · Architecture

```
app/
  layout.tsx              # owns <CustomCursor />, fonts, header nav, Footer
  page.tsx                # Hero → Manifesto → Collection → Atelier
  globals.css             # palette + @utility type-* classes (append-only in recent passes)
  test/page.tsx           # RippleLink + CustomCursor harness — do not touch
  collection/[slug]/page.tsx  # ProductHero + ProductDetails only (old blocks removed)

components/
  fluid/
    FluidCanvas.tsx       # webgl-fluid wrapper, ambient + reseed() handle, reduced-motion fallback
    fluid-presets.ts      # still / amber / undertow + ambientInterval
  transitions/
    PourTransition.ts     # clipPath pour, route transition, reduced-motion safe
  ui/
    CustomCursor.tsx      # state machine (default/link/pour/drag/view/read/stir + press)
    RippleLink.tsx        # ripple + pour route transition; accepts style, as="button", data-cursor
  sections/
    Hero.tsx              # home hero
    Manifesto.tsx
    Collection.tsx        # ScentRow list
    ProductHero.tsx       # /collection/[slug] hero
    ProductDetails.tsx    # notes pyramid, editorial pull, bottle, buy, pairings, atelier
    Atelier.tsx           # home atelier section
    Footer.tsx

lib/
  products.ts             # all product data (names, prices, notes, editorial, atelier)
  reduced-motion.ts       # prefersReducedMotion, useReducedMotion, useFinePointer
```

---

## 5 · What currently works (verified)

### Cursor system
- 7 contextual states + press transient, sizes and labels per state
- Pill-backed label at 15.9–20.1:1 contrast (background-independent)
- Gated on `any-pointer: fine`, bails on reduced-motion and touch
- Data attributes wired: hero fluid → `stir` (auto), CTA/nav/footer/cards/pairings → `pour`, manifesto → `read`, product fluid → `drag`

### Fluid sim
- Home hero: **alive on input, flat-ink at t=60s** (open issue #25)
- Product pages: `ambient: true` + `reseed()` on IntersectionObserver re-entry — never flat at t=60s
- Reduced-motion fallback: CSS radial gradient at 0.55 opacity
- **Known leak**: RAF loop doesn't terminate on unmount (issue #7, deferred)

### Hero contrast (home)
- Extended Layer A gradient + Layer B local wash + text-shadow
- Headline: 10.58 / 7.42 / 11.21 / 12.06 at t=0/2s/15s/60s
- Subheadline: 6.09 / 6.03 / 6.09 / 6.10 — all pass AA
- **But**: scrim reads as "dark rectangle over fluid," not "text inside fluid" — this is the current design complaint

### Product pages (`/collection/still|amber|undertow`)
- All six ProductDetails sections render: notes pyramid, editorial pull, drag-to-tilt bottle, size+buy, pairings, atelier
- Drag-to-tilt bottle works on desktop and touch (12° tilt, 10.8° skew, spring-back 700ms)
- Pour transition on pairing card click works
- Add to vessel wired via `RippleLink as="button"` (closes #9)
- **Product hero text fails AA** over live fluid (issue #27): mega h1 at 2.15–2.75:1 (needs 3), hairline micro at 1.23–3.36:1 (needs 4.5)

### Typography
- All named sections now have ≥3 distinct scales
- Signature pairing (mega near micro) visible on home + all product pages
- New: `@utility type-*` classes, CSS custom properties for tokens

### Pour transition
- Numeric clipPath tween, auto-radius from clicked element, blurred halo, re-entrancy guard
- Routes: `/` → `/collection/[slug]` works end-to-end
- Reduced-motion: instant

### Accessibility / gates
- `prefers-reduced-motion`: fluid disabled, cursor bails, ripples suppressed, pour instant, notes appear without stagger, bottle no spring-back
- Mobile 375×667: no overflow, touch drag works, native cursor, all sections stack
- `::selection` styled amber-on-ink

---

## 6 · Open issues (agent-tracked in AGENTS.md, current snapshot)

| # | Issue | Priority |
|---|---|---|
| 3 | Home hero fluid goes flat-ink at t=60s (same as product pages got solved with ambient) | High — **#25** |
| 7 | `webgl-fluid` RAF loop never terminates on unmount (GPU leak) | High before deploy |
| 8 | Palette duplication `--teal` vs `--color-undertow` (visibly different) | Medium |
| 17 | Reduced-motion home hero: extended scrim swamps CSS fallback gradient | Medium |
| 20 | Stir-trail particles deferred (optional) | Low |
| 22 | Invented 100ml prices marked `[FICTION]` in code comments | Acceptable — marked |
| 23 | Editorial + atelier placeholders `[FICTION — USER WILL REPLACE]` visible in UI | **User must write** |
| 24 | framer-motion `useReducedMotion()` broken — use `lib/reduced-motion.ts` | Documented |
| 25 | Home hero flat-at-rest (formerly #3) | High |
| 27 | Product hero mega h1 + micro hairline fail AA over live fluid | **High — blocks "done"** |
| 28 | Footer "Pour slowly." sign-off copy missing | User decision |
| 29 | Two eyebrow definitions coexist (0.6875/0.2em vs 0.7/0.18em) | Small, one-line fix |

**Resolved** (recent): #1 hero pointer events, #2 hero contrast on home, #4 cursor states, #6 typography scale, #9 Add to vessel, #13 hero contrast system, #14 Pour label, #16 duplicate ::selection, #18 product hero pointer events, #19 label legibility, #21 content duplication, #23 (partial — still needs user copy)

---

## 7 · What the user has explicitly asked for (not yet built)

These are from a design feedback message the user sent with site copy. They're the current *design ambition* brief:

1. **Hero text needs to feel "on top of the swirls"** — currently lost. Needs amber glow (not black shadow), fluid-masking (not scrim), grain, and an entrance where letters emerge from the fluid. *(Prompt for this was written — not yet sent.)*

2. **"Big text as well, a variety of text sizes, more cool components, cutting edge, the works."** The site *has* the type scale but doesn't *use* it ambitiously. Specific asks:
   - **Atelier timings** ("12–90 days", "6 weeks–3 months") should be display-scale numbers, not inline text
   - **House note** ("A fragrance is a liquid before it is a smell...") should be one 15vw line, then three micro paragraphs — extreme contrast, not even stacking
   - **Collection ("Three pours")** should be horizontal scroll, one product per screen, pinned with `position: sticky` (not scrolljacked)
   - **Product hero** should be asymmetric: product name bottom-left small, 70% empty fluid above, price+buy top-right micro — negative space as design
   - **Manifesto** should be staggered (indent 0/30/60% with 01/02/03 mono labels)
   - **One 300px-tall word** somewhere on the site — clipped, half off-screen, the screenshot moment

3. **Text placement "needs to be on point."** Current layouts are safe/centered. The user wants editorial asymmetry.

4. **"The hero effect is nice but needs more, much more."** The fluid is good; the *treatment of the type on the fluid* is the gap.

---

## 8 · Copy inventory (user-supplied, in the site or to be integrated)

The user pasted complete copy for the site. It exists in `lib/products.ts` and the section components. Key voice lines to preserve:

- "A fragrance is a liquid before it is a smell. We build for the way it moves, then bottle that."
- "Most perfume sites sell you a photograph of somewhere you have never been. We would rather show you the substance: how long a scent takes to arrive, how long it holds a line, whether it settles or keeps pulling."
- "Click a name and the screen fills with it before the page does."
- "A perfume that has not rested smells like three separate arguments for the first hour on skin."
- "Slow work, on purpose."

**Product data:**
- **Still** — White floral · musk — Thin · settles the moment you stop — Eau de parfum, 50ml, $185
- **Amber** — Resin · tobacco — Viscous · moves late, leaves a trail — Extrait de parfum, 30ml, $240
- **Undertow** — Marine · green — Turbulent · never quite settles — Eau de parfum, 50ml, $195

**Notes (Undertow example):**
- Top: sea salt, green fig, watercress
- Heart: black tea, cypress, kelp absolute
- Base: oakmoss, ambergris, cedar ash

**Atelier (from copy):**
- Sourcing: Orris butter from three growers in Tuscany, kelp off the Breton coast, labdanum from Spanish rock rose. 12–90 days.
- Tincture: Resins and mosses dissolved cold and left alone. 6 weeks–3 months.
- Rest: Bottled, then parked. A perfume that has not rested smells like three separate arguments for the first hour on skin.

**Two `[FICTION — USER WILL REPLACE]` placeholders still need real copy:**
- **Editorial pull** (per product page) — one italic line, per product
- **Atelier line** (per product page) — one sentence

---

## 9 · The workflow (how we've been operating)

- **`AGENTS.md` at repo root** — read at start of every agent session. Contains: priorities, non-negotiable rules, design system, cursor states table, interaction inventory, component contracts, verification protocol, reporting format, anti-patterns, open issues.
- **Prompt → agent → report → paste back → I review → next prompt.** The user copies one full prompt at a time. Never partial, never with edits to delete.
- **Agent is generally excellent** — self-corrects false claims, flags judgment calls, holds rule-4 (no-invented-copy) with three refusals in recent passes. Watch for: composing copy when placeholder was specified, refactoring when only a prop was asked for.
- **Reporting format**: Changed / Verified / Judgment calls / Open issues. Pass/fail per item, no softening.
- **Screenshots** go to `/tmp/opencode/shots/<task>-<timestamp>/`. Recent: `typography-20261104-194851` (40 files).
- **Pre-delete backup** at `/tmp/opencode/pre-delete/<timestamp>/` — used when a file had to go to make the build pass.

---

## 10 · Where we are, in one paragraph

The site is **structurally complete** (all sections, all routes, all interactions wired) and **typographically scaled** (≥3 scales per section, signature mega-near-micro pairing visible). It passes build, lint, mobile, reduced-motion, and cursor-state verification. It is **not portfolio-ready** yet because: (a) the product hero text fails WCAG AA over the live fluid (#27), (b) the home hero goes flat-ink at t=60s (#25), (c) the user wants a *design ambition* pass — the copy is excellent but the layout is safe (no extreme type moments, no editorial asymmetry, no horizontal collection scroll, no display-scale numbers in the Atelier), (d) the hero text treatment feels like "text on a dark rectangle" not "text in fluid," and (e) two `[FICTION — USER WILL REPLACE]` placeholders are still in the UI (editorial + atelier) that must be written by the user, not the agent.

---

## 11 · Where we need to be, in order

**Phase 1 — Close the functional fails** (small passes, high priority)
1. Product hero contrast — mask the fluid behind the text zone (same treatment as home), verify AA at all 4 timestamps
2. Home hero ambient + reseed on re-entry (issue #25) — same pattern product pages got
3. Eyebrow consolidation (#29) — one definition, delete the other
4. Reduced-motion home hero (#17) — fallback gradient needs to be visible under the extended scrim

**Phase 2 — Hero text treatment** (the design complaint)
5. Amber glow + fluid mask + grain + letters-emerge-on-load (the 4-move spec already drafted, prompt queued)

**Phase 3 — Editorial layout ambition** (the "cutting edge" pass)
6. **Atelier timings as display numbers** — "12–90 days" at 200px, mono, one per screen
7. **House note** — one 15vw line, then three micro paragraphs staggered
8. **Manifesto** — indented 0/30/60%, `01 / House note` style micro labels
9. **Collection → horizontal scroll** — one product per viewport, pinned via `position: sticky`
10. **Product hero asymmetric** — name bottom-left small, 70% empty fluid, price top-right micro
11. **One 300px word somewhere** — clipped, half off-screen, screenshot moment

**Phase 4 — Remaining issues & copy**
12. `webgl-fluid` RAF leak fix (#7)
13. Palette consolidation (#8)
14. Footer "Pour slowly." — user decision (#28)
15. **User writes editorial + atelier sentences** (issue #23) — must be the user, not the agent

**Phase 5 — Portfolio packaging**
16. **Case study page** — written by the user, in chat with me. Explains: material choice, motion principles, trade-offs, what was rejected. This is the piece that makes it a portfolio artifact, not a demo.

---

## 12 · How to resume

**If resuming with a new agent session:**
> "Read AGENTS.md first. Acknowledge rules. Then read PROJECT.md. Then [specific task prompt]."

**If resuming with me (Claude) in a fresh conversation:**
> "VESSEL project — see PROJECT.md above. Last completed: typography pass PASS with two contrast fails (#27, plus #25 still open). Next: [Phase 1 item]. Generate the agent prompt."

**If unsure where to start:** Phase 1, item 1 (product hero contrast) — it's the only remaining hard functional fail and it unblocks "site is technically done."

---

## 13 · What is genuinely good and should not be touched

- The fluid-as-material concept and the three-preset system (still/amber/undertow read distinctly)
- The cursor state machine and pill-backed label
- The pour transition (numeric clipPath, auto-radius, halo, reduced-motion safe)
- The typography scale system (`type-*` utilities)
- The AGENTS.md discipline loop (rules → report → fix violation → append anti-pattern → next task)
- The product-page structure (six sections, all working, bottle drag is genuinely novel)

## 14 · What must not happen

- The agent inventing the editorial pull or atelier line — those are voice, user writes them
- Deleting `app/test/page.tsx` — it's the smoke test
- Re-enabling `WEBGL_lose_context` in FluidCanvas cleanup (Strict Mode breaks it)
- Removing `prefers-reduced-motion` checks anywhere
- Adding a fourth font family or a second 3D effect (one material only)
- Adding dependency without stating package, version, bundle impact, reason
- Deleting files without moving to `/tmp/opencode/pre-delete/`
- Consolidating palette without the audit
- Restructuring folders without approval

---

**End of handoff.** Paste this at the start of the next conversation and we're aligned on context immediately.
