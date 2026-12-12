# VESSEL: next-level pass (3D vessels, liquid moments, copy)

You are working in the VESSEL repo. Read `AGENTS.md` in full first and acknowledge
its rules in one line. Everything there still applies unless this brief says
otherwise. Run the site with `npm run dev -- --port 3311`.

## Goal

The stirred home hero is award-level. Everything after it is a well-set dark
template. Carry the hero's quality through the whole site by adding real 3D glass
vessels and liquid moments, so that every section has something worth a screenshot.

The Material rule in `AGENTS.md` has already been changed to allow this: 3D is
encouraged when it serves liquid or glass. Unrelated 3D is still banned.

## Already approved by running this brief

- **New dependency:** `three@0.187.0`, plus `@types/three@0.187.0` as a dev dependency.
  - Measured with esbuild, for WebGLRenderer, LatheGeometry, MeshPhysicalMaterial,
    ShaderMaterial, PMREMGenerator and RoomEnvironment: about 549 KB minified,
    about 136 KB gzipped.
  - Use plain three. Do not add React Three Fiber, drei, or any other package.
  - Load it only through a dynamic `import()`, after first paint.
  - Add it to the Stack line in `AGENTS.md`.
- **Library patching:** vendoring `webgl-fluid` into `components/fluid/`, if you
  need it for Phase 1. Check its LICENSE first and keep the license text.
- **Additive data:** a new per-scent slosh table in `fluid-presets.ts`. Do not change
  the existing `presets` or the `Product` type.
- **New files:** inside the existing folders only, mainly `components/fluid/`. No new
  routes, folders, or context providers.

## Not approved: stop and ask

- Any other dependency.
- Overwriting `app/layout.tsx`, `app/globals.css`, or `components/fluid/FluidCanvas.tsx`
  without showing a diff first. This rule is unchanged, and this brief touches
  FluidCanvas and globals.css.
- Calling `WEBGL_lose_context` in FluidCanvas cleanup (rule 5).
- Removing a `prefers-reduced-motion` check, or deleting any file (rules 6 and 1).
- Changing any locked string: the `atelier`, `editorial`, and `description` fields in
  `lib/products.ts`. Do not invent prices, durations, notes, or other product facts.
- Any time motion and legibility conflict and this brief does not settle it.

## Facts already checked, so do not rediscover them

- `webgl-fluid` runs its own `requestAnimationFrame` loop with no cancel, no destroy,
  and no pause API. Its internal `PAUSED` flag only skips the simulation step and the
  loop still renders.
- The library also binds `keydown` on `window`: `P` toggles pause and Space adds
  splats. This fires on normal page use.
- Its config cannot change after init, so one canvas cannot switch dye between routes.
  Do not build a single shared fluid canvas. Use separate instances that mount near
  the viewport and pause when off-screen.
- `fireSplatAt` in FluidCanvas sends synthetic `mousemove` events, and that is the only
  way to splat programmatically.
- `Hero.tsx` does not pass `ambient`, so `ambientInterval` in `heroPreset` does nothing
  and the hero goes flat at rest (open issues #3 and #25).
- No ScrollTrigger is used anywhere yet. It ships with the installed `gsap`, so it is
  not a new dependency.

## Phase 1: Foundations (do this first)

1. **Pause the fluid.** Stop the render loop when a canvas is off-screen or the tab is
   hidden (#7). Stop `P` and Space from affecting the sim. A wrapper may be enough, or
   vendor the library and expose `pause`, `resume`, and `destroy`. Prove it by counting
   RAF callbacks while scrolled away from the hero.
2. **Fix the hero colour.** The oxblood dye (`#632938`) builds up to bubblegum pink when
   stirred. Tune `heroPreset` until heavy stirring stays wine-dark. Bloom is already off,
   so tune dye strength and dissipation. Compare screenshots before and after.
3. **Keep the hero alive.** Pass `ambient` so it never rests on flat ink. Re-measure
   headline and subhead contrast at t=0, 2s, 15s, and 60s.
4. **Fix these defects:**
   - The sticky chapter label overlaps "Three pours" at 1440px and repeats the eyebrow
     beside it. It must never overlap a heading at any width from 1400px up.
   - Collection data columns are misaligned because "Extrait de parfum" pushes Amber's
     columns left. Use fixed column widths so all three rows line up.
   - The cursor's "Pour" pill covers the row data on hover. Move it clear of the text.
   - Taglines truncate at 390px ("Slow resin, held …"). Let them wrap.
   - Product-hero text over the fluid fails AA (#27). Fix it with a feathered veil like
     `.hero-veil`, with no visible edge, or by dimming the ambient bursts.
   - There is no Open Graph image. Add one through Next's file-based metadata, using a
     real capture of the stirred hero.

## Phase 2: Copy (apply exactly, in one pass)

| # | File | Before | After |
|---|---|---|---|
| 1 | `Manifesto.tsx` | The thin ones close over the moment you stop moving. The heavy ones drag. The turbulent one never quite finishes settling, | Still closes over the moment you stop moving. Amber drags. Undertow never quite finishes settling, |
| 2 | `Collection.tsx` | Click a name and the screen fills with it before the page does. | Draw one line through all three. Then choose a name, and the screen fills with it before the page does. |
| 3 | `ProductHero.tsx` | Move through the surface. This one is tuned to the way {name lowercased} settles on skin. | Draw through the surface. It moves here the way {product.name} moves on skin. |
| 4 | `ProductDetails.tsx` | Choose the size | Poured in one size |
| 5 | `Atelier.tsx` | Nothing arrives that we cannot name the field of. | Nothing arrives unless we can name where it grew. |

Why each one changes:

1. There is one thin scent and one heavy scent, so the plurals are wrong.
2. "Click" fails on touch, and the line now describes the new Collection interaction.
3. The current line reads "the way still settles" on one product and claims Undertow
   settles on another, while its own label says it never does. Fix 3 replaces the
   lowercase decision recorded in #38, so mark #38 resolved.
4. There is only one size, so there is nothing to choose. The "Format" eyebrow stays (#36).
5. Kelp does not come from a field.

Copy fix 2 goes live with Phase 4. Grep to confirm each old string is gone.

Log these as open issues and do not change them:

- "Est. 2024" and the Atelier sourcing and durations are product facts that live outside
  `lib/products.ts` (rule 4).
- Undertow's locked line says "off the heat", while the Atelier says resins and mosses
  are dissolved cold. Check whether these conflict.

## Phase 3: The vessel engine (test before building on it)

Build one reusable 3D vessel and one renderer:

- **Stage:** one transparent, fixed, `pointer-events: none` canvas per page, mounted from
  the page rather than `app/layout.tsx`. It draws into DOM "slots" using
  `getBoundingClientRect` and scissor viewports. That means one WebGL context however
  many bottles are on screen. It sits above page content and below the header and cursor.
  Slots stay as normal DOM elements, so `data-cursor` keeps working.
- **Bottle:** procedural only, with no downloaded models. Lathe geometry for the body and
  shoulders, plus collar, cap, and a label drawn to a canvas texture from
  `product.concentration`. Physically based glass, lit by `RoomEnvironment` through PMREM.
- **Liquid:** a surface plane inside the glass, with a bright meniscus line, coloured from
  `product.accent`. Drive tilt with a damped simulation, per scent:
  - **Still:** quick, light, settles almost immediately.
  - **Amber:** heavy, moves late, creeps back.
  - **Undertow:** keeps rocking long after you stop.
- **Fallbacks:**
  - No WebGL, or init fails: the existing CSS `.vessel` and flacon stay visible.
  - `prefers-reduced-motion`: one static frame, with no slosh, orbit, or scroll motion.
  - Touch or small screens: cap DPR at 1.5 and swap transmission for a cheaper Fresnel
    look if needed.
  - Render only when something is visible or moving. Dispose geometry, materials, and
    the renderer on unmount, and survive Strict Mode's double mount.

**Checkpoint:** show the bottle on the product page first. Report screenshots and bundle
size, then continue. If the glass reads as plastic or a toy, fix that before Phase 4.

## Phase 4: The moments

1. **Product page, "in hand".** Replace the flat flacon with the 3D bottle on a
   near-full-viewport stage. Drag turns it fully around, with inertia, and tips it, and
   the liquid responds with that scent's physics. Arrow keys do the same. Remove the dead
   space around it. Keep the spec list and the caption.
2. **Collection, "one stroke, three viscosities".** This is the site's key demonstration.
   Replace the flat boxes with live bottles. A single pointer stroke across the section
   sloshes all three at once, so the difference between scents is visible side by side.
   On touch, use the scroll or swipe velocity.
3. **Hero vessel.** Add a glass bottle in the empty area: to the right of the headline on
   desktop, and in the dead middle of the screen on mobile, where it also solves that
   layout. Stirring nearby tips it and sloshes it. Time-box 1 hour to try refracting the
   live fluid through the glass with a texture from the fluid canvas. If the library's
   drawing buffer makes that unreliable, drop it and say so. Pointer events must still
   reach the fluid, and the headline must stay readable.
4. **Scroll story on the home page, using ScrollTrigger:**
   - One glass drop falls from the hero and splashes into a pool behind the Manifesto.
   - Add scroll-linked reveals to Manifesto, Collection, and Atelier. Today they have none.
   - Atelier pins while a vessel fills through four visual states: sourcing, tincture,
     rest, then sealed with the cap dropping on. The fourth state has no text, so no new
     copy is needed. This satisfies the inventory's four-state Atelier item.
   - Add the amber scroll-progress hairline (linear easing is allowed for progress).
5. **A pour that pours.** Replace the rounded double rectangle in `PourTransition.ts` with
   a wet, uneven animated edge, using no new dependency. The fill should become the first
   frame of the product hero, so no cut is visible. Keep its props, its `finally`
   overflow restore, and the instant reduced-motion path.
6. **"Add to vessel".** Replace the text-only change with a drop that travels from the
   button and fills a tiny vessel in the nav. Use local component or DOM state only, with
   no provider. Do not build a cart. Keep the "In the vessel." confirmation.
7. **Footer pool.** Make the footer's end a stirrable full-bleed fluid surface, mounted and
   paused like the others. "Pour slowly." stays once, in `type-editorial` (#28). Check its
   contrast at rest and while stirred.
8. **Finish the inventory.** Add magnetic CTAs within an 80px radius, and bloom each note
   in the pyramid as a pigment drop on scroll-into-view. On phones, add tilt-to-slosh with
   device orientation, asked for only after a user tap (iOS requires permission), with
   touch as the fallback.

Follow the easing and timing tables in `AGENTS.md` for all UI motion. Every section must
keep at least three type scales.

## Done means

Run the full Verification protocol in `AGENTS.md`, and add these checks:

- Three.js stays out of the initial JS chunk. Report the real chunk sizes.
- Report the number of WebGL contexts live at once on `/` and `/collection/amber`.
- Confirm the fluid loop and the 3D loop are idle when off-screen.
- Take screenshots of all three bottles mid-slosh, the Atelier at each state, and the pour
  mid-transition.
- Headless software rendering cannot judge frame rate. Do not claim 60fps from it. List a
  short real-GPU check for the owner to run on a laptop and a phone.

Update `AGENTS.md`: tick inventory items that truly work, resolve the issues you closed,
and append new ones. Use its Reporting format and report pass or fail per item. Do not
commit unless asked.
