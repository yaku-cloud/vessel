'use client';

import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '@/lib/reduced-motion';
import { SloshSim } from './vessel-slosh';
import { products } from '@/lib/products';
import type { Bottle } from './vessel-bottle'; // type-only: stays out of the graph
import {
  getVesselSlots,
  installVesselStageHooks,
  onVesselRegistryChange,
  type SlotState,
} from './vessel-registry';

/**
 * One transparent, fixed, pointer-events:none WebGL canvas per page — mounted
 * from the page (never app/layout.tsx). Every registered slot is drawn into
 * its DOM rect with a scissor viewport, so N bottles share ONE context.
 *
 * Layering: z-index 25 — above page content (.section-chapter z-20), below
 * the header (z-30) and the cursor (z-10000). Slots stay ordinary DOM nodes,
 * so data-cursor and pointer events keep working right through this canvas.
 *
 * Scheduling: the loop runs only while a slot is on-screen AND something is
 * moving (slosh, yaw glide, tilt ease), waking on scroll/resize/registry
 * changes/impulses. prefers-reduced-motion renders static frames on demand —
 * no slosh, no orbit, no drag — and three is imported dynamically after the
 * first paint, so it never lands in the initial JS chunk.
 */
export function VesselStage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    let teardown: (() => void) | null = null;

    const start = async () => {
      if (cancelled) return;
      let THREE: ThreeModule;
      let RoomEnvironment: RoomEnvironmentCtor;
      let bottleModule: typeof import('./vessel-bottle');
      try {
        // All three are async so THREE never lands in the initial JS chunk —
        // vessel-bottle statically imports three, so it must load with it.
        [THREE, { RoomEnvironment }, bottleModule] = await Promise.all([
          import('three'),
          import('three/examples/jsm/environments/RoomEnvironment.js'),
          import('./vessel-bottle'),
        ]);
      } catch {
        return; // bundler/network failure → slots keep their CSS fallback
      }
      if (cancelled) return;
      try {
        teardown = createEngine(canvas, THREE, RoomEnvironment, bottleModule);
      } catch {
        // No WebGL / init failed → CSS fallbacks stay visible (data-vessel-live
        // never gets set).
      }
    };

    // Three (~150 KB gzipped) is only requested once a bottle is about to be
    // seen: on the home page the hero bottle is on screen at once, on product
    // pages the vessel chapter is far below the fold, so it waits for scroll.
    // Double rAF keeps the request after the first paint either way.
    let raf1 = 0;
    let raf2 = 0;
    let armed = false;
    const near = () => {
      const reach = window.innerHeight * 1.5;
      for (const slot of getVesselSlots()) {
        const r = slot.el.getBoundingClientRect();
        if (r.bottom > -reach && r.top < window.innerHeight + reach) return true;
      }
      return false;
    };
    const check = () => {
      if (armed || cancelled || !near()) return;
      armed = true;
      window.removeEventListener('scroll', check);
      offRegistry();
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => void start());
      });
    };
    window.addEventListener('scroll', check, { passive: true });
    const offRegistry = onVesselRegistryChange(check);
    raf1 = requestAnimationFrame(check);

    return () => {
      cancelled = true;
      window.removeEventListener('scroll', check);
      offRegistry();
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      teardown?.();
      teardown = null;
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="vessel-stage"
      data-testid="vessel-stage"
    />
  );
}

type ThreeModule = typeof import('three');
type RoomEnvironmentCtor =
  typeof import('three/examples/jsm/environments/RoomEnvironment.js')['RoomEnvironment'];

function createEngine(
  canvas: HTMLCanvasElement,
  THREE: ThreeModule,
  RoomEnvironment: RoomEnvironmentCtor,
  bottleModule: typeof import('./vessel-bottle')
): () => void {
  const { buildBottle, PROPORTIONS } = bottleModule;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
    // The loop idles when nothing moves; without a preserved buffer, screen
    // captures of the composited page read discarded pixels (headless
    // verification renders garbage). Costs a little fill-rate; buys correct
    // screenshots and canvas.toDataURL().
    preserveDrawingBuffer: true,
  });
  renderer.autoClear = false;
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const dprCap = () => (coarse || window.innerWidth < 1024 ? 1.5 : 2);
  const applySize = () => {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap()));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  };
  applySize();

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;

  const key = new THREE.DirectionalLight(0xffffff, 1.35);
  key.position.set(2.4, 4.2, 3.4);
  const rimLight = new THREE.DirectionalLight(0xffffff, 0.55);
  rimLight.position.set(-3.2, 1.4, -2.2);
  const amb = new THREE.AmbientLight(0xffffff, 0.22);
  scene.add(key, rimLight, amb);

  const camera = new THREE.PerspectiveCamera(26, 1, 0.05, 60);
  const reduce = prefersReducedMotion();

  const bottles = new Map<HTMLElement, Bottle>();
  const sloshes = new Map<HTMLElement, SloshSim>();

  // Live-fluid environment grab (hero glass reflects the dye it sits on).
  // The fluid's drawing buffer is only valid inside the frame that rendered
  // it — both loops are rAF-driven and the stage registers after the fluid,
  // so the grab lands in the same task. Slots with refractFrom are only
  // visible while their fluid is running, which keeps that invariant.
  let refractTex: import('three').CanvasTexture | null = null;
  let refractCtx: CanvasRenderingContext2D | null = null;
  let lastRefract = 0;
  const REFRACT_W = 256;
  const REFRACT_H = 160;

  const syncSlots = () => {
    const live = new Set<HTMLElement>();
    for (const state of getVesselSlots()) {
      live.add(state.el);
      if (bottles.has(state.el)) continue;
      const product = (products as Record<string, (typeof products)[keyof typeof products]>)[state.opts.slug];
      const bottle = buildBottle({
        accent: state.opts.accent,
        concentration: state.opts.concentration,
        name: product?.name ?? '',
        volume: product?.volume ?? '',
        proportion: PROPORTIONS[state.opts.slug] ?? PROPORTIONS.still,
      });
      scene.add(bottle.root);
      bottles.set(state.el, bottle);
      sloshes.set(state.el, new SloshSim(state.opts.slug));
      state.el.dataset.vesselLive = '1'; // hides the CSS fallback
    }
    for (const [el, bottle] of bottles) {
      if (live.has(el)) continue;
      scene.remove(bottle.root);
      bottle.dispose();
      bottles.delete(el);
      sloshes.delete(el);
      delete el.dataset.vesselLive;
    }
  };

  let raf = 0;
  let slowTimer = 0;
  let running = false;
  let last = 0;

  const stopLoop = () => {
    if (raf) cancelAnimationFrame(raf);
    if (slowTimer) clearTimeout(slowTimer);
    raf = 0;
    slowTimer = 0;
    running = false;
  };

  const wake = () => {
    if (document.hidden) return;
    if (slowTimer) {
      clearTimeout(slowTimer);
      slowTimer = 0;
    }
    if (running && raf) return; // full-rate frame already pending
    if (!running) {
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    } else {
      // slow keep-alive pending — promote to an immediate frame
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };

  const uninstallHooks = installVesselStageHooks(
    (state, ix, iy) => {
      sloshes.get(state.el)?.impulse(ix, iy);
      wake();
    },
    wake
  );
  const unsubscribe = onVesselRegistryChange(() => {
    syncSlots();
    wake();
  });
  syncSlots();

  const onScrollOrResize = () => wake();
  const onVisibility = () => {
    if (document.hidden) stopLoop();
    else wake();
  };
  window.addEventListener('scroll', onScrollOrResize, { passive: true });
  window.addEventListener('resize', onScrollOrResize, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);

  function updateSlot(state: SlotState, bottle: Bottle, sim: SloshSim, dt: number) {
    if (state.nudgeYaw !== 0 || state.nudgePitch !== 0) {
      state.yawVel += state.nudgeYaw * 10;
      state.targetTiltX = clamp(state.targetTiltX + state.nudgePitch, -0.35, 0.35);
      state.nudgeYaw = 0;
      state.nudgePitch = 0;
    }
    if (!state.dragging) {
      state.yaw += state.yawVel * dt;
      state.yawVel *= Math.exp(-dt * 2.0); // exponential glide — never springy
      if (Math.abs(state.yawVel) < 0.0015) state.yawVel = 0;
    }
    const ease = 1 - Math.exp(-dt * 5.5);
    state.tiltX += (state.targetTiltX - state.tiltX) * ease;
    state.tiltZ += (0 - state.tiltZ) * ease;

    // Liquid chases world-level (inverse of the bottle's tilt) with the
    // scent's own stiffness/damping — this is where the viscosities differ.
    sim.update(dt, -state.tiltX, -state.tiltZ);

    bottle.yaw.rotation.y = state.yaw;
    bottle.tilt.rotation.x = state.tiltX;
    bottle.tilt.rotation.z = state.tiltZ;
    bottle.setLiquidTilt(sim.angleX, sim.angleZ);
    bottle.setFill(state.fill);
    bottle.setCapLift(state.capLift);
  }

  function renderSlot(state: SlotState, bottle: Bottle, rect: DOMRect, vw: number, vh: number) {
    const prop = PROPORTIONS[state.opts.slug] ?? PROPORTIONS.still;
    const extra = state.opts.scale ?? 1;
    const bottleH = 1.0 * prop.y * extra;
    const bottleW = 0.64 * Math.max(prop.x, prop.z) * extra;

    const aspect = Math.max(rect.width, 1) / Math.max(rect.height, 1);
    camera.aspect = aspect;
    const vFov = (camera.fov * Math.PI) / 180;
    // 0.74 leaves headroom for tipping: pitched toward the camera the base
    // swings out and used to be clipped by the slot's scissor edge.
    const fitH = (bottleH / 0.74) / 2 / Math.tan(vFov / 2);
    const fitW = bottleW / 0.76 / 2 / Math.tan(vFov / 2) / aspect;
    const dist = Math.max(fitH, fitW);
    const midY = 0.5 * prop.y * extra;
    camera.position.set(0, midY, dist);
    camera.lookAt(0, midY, 0);
    camera.updateProjectionMatrix();

    const y0 = vh - rect.bottom;
    renderer.setViewport(rect.left, y0, rect.width, rect.height);
    renderer.setScissor(rect.left, y0, rect.width, rect.height);
    renderer.setScissorTest(true);
    // Every bottle lives at the origin of one shared scene, so draw ONLY this
    // slot's bottle — otherwise all bottles stack in every viewport (each
    // collection row showed all three scents superimposed).
    for (const other of bottles.values()) other.root.visible = other === bottle;
    renderer.render(scene, camera);
  }

  function frame(now: number) {
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const wantW = Math.round(vw * renderer.getPixelRatio());
    if (canvas.width !== wantW || canvas.height !== Math.round(vh * renderer.getPixelRatio())) {
      applySize();
    }

    renderer.setScissorTest(false);
    renderer.clear();

    let visible = 0;
    let moving = false;

    for (const state of getVesselSlots()) {
      const bottle = bottles.get(state.el);
      const sim = sloshes.get(state.el);
      if (!bottle || !sim) continue;
      const rect = state.el.getBoundingClientRect();
      const onScreen =
        rect.width >= 4 &&
        rect.height >= 4 &&
        rect.bottom > -16 &&
        rect.top < vh + 16 &&
        rect.right > -16 &&
        rect.left < vw + 16;
      state.visible = onScreen;
      if (!onScreen) continue;
      visible++;

      if (reduce) {
        // Static frame: no slosh, no orbit, no drag — layout tracking only.
        bottle.yaw.rotation.y = state.yaw;
        bottle.tilt.rotation.x = state.targetTiltX;
        bottle.tilt.rotation.z = 0;
        bottle.setLiquidTilt(0, 0);
        bottle.setFill(state.fill);
        bottle.setCapLift(state.capLift);
      } else {
        updateSlot(state, bottle, sim, dt);
        if (
          sim.energy > 0.0015 ||
          Math.abs(state.yawVel) > 0.002 ||
          state.dragging ||
          Math.abs(state.targetTiltX - state.tiltX) > 0.0015
        ) {
          moving = true;
        }
      }

      // Sample the live fluid as this bottle's environment (throttled ~10Hz).
      const src = state.opts.refractFrom?.();
      if (src && src.width > 0 && now - lastRefract > 90) {
        lastRefract = now;
        try {
          if (!refractCtx) {
            const off = document.createElement('canvas');
            off.width = REFRACT_W;
            off.height = REFRACT_H;
            refractCtx = off.getContext('2d');
            refractTex = new THREE.CanvasTexture(off);
            refractTex.mapping = THREE.EquirectangularReflectionMapping;
            refractTex.colorSpace = THREE.SRGBColorSpace;
          }
          refractCtx?.drawImage(src, 0, 0, REFRACT_W, REFRACT_H);
          if (refractTex) {
            refractTex.needsUpdate = true;
            bottle.setEnvMap(refractTex);
          }
        } catch {
          // tainted/zero-size buffer → keep the RoomEnvironment default
        }
      }

      renderSlot(state, bottle, rect, vw, vh);
    }

    if (reduce) {
      // Static pass on demand (scroll/resize/registry): no slosh, no orbit.
      running = false;
      raf = 0;
      return;
    }
    if (visible === 0) {
      // Nothing on screen → the loop sleeps entirely (verified by RAF count).
      running = false;
      raf = 0;
      return;
    }
    if (moving) {
      raf = requestAnimationFrame(frame);
    } else {
      // Visible but still: keep a slow heartbeat (~2.5fps) so the compositor
      // layer stays valid — full-rate only when something is actually moving.
      raf = 0;
      slowTimer = window.setTimeout(() => {
        slowTimer = 0;
        if (!running) return;
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }, 400);
    }
  }

  wake();

  return () => {
    stopLoop();
    window.removeEventListener('scroll', onScrollOrResize);
    window.removeEventListener('resize', onScrollOrResize);
    document.removeEventListener('visibilitychange', onVisibility);
    uninstallHooks();
    unsubscribe();
    for (const bottle of bottles.values()) bottle.dispose();
    bottles.clear();
    sloshes.clear();
    refractTex?.dispose();
    refractTex = null;
    refractCtx = null;
    envRT.dispose();
    pmrem.dispose();
    renderer.dispose();
    // Deliberately no forceContextLoss()/WEBGL_lose_context: Strict Mode
    // remounts against the same canvas element (VESSEL rule 5).
  };
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}
