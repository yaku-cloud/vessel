import * as THREE from 'three';
import {
  MARK_H,
  MARK_LEVEL_Y,
  MARK_OUTLINE,
  MARK_SERIFS,
  MARK_SERIF_STROKE,
  MARK_STROKE_L,
  MARK_STROKE_R,
  MARK_TILT_DEG,
  MARK_W,
} from '@/components/ui/wordmark-geometry';

/**
 * Procedural glass flacon — lathe body/shoulders, collar, cap, canvas label.
 * No downloaded models. One bottle per slot, built once, reused for the life
 * of the stage.
 *
 * Glass is drawn as an alpha overlay (transmission samples an empty scene on a
 * transparent canvas and goes milky — measured earlier), so it is assembled
 * from layers, back to front:
 *   1. back-face tint      — darkens the far wall so the empty neck has depth
 *   2. liquid              — opaque shader, shaped to the INSIDE of the glass
 *                            and cut by a true level plane (no cylinder that
 *                            can poke through the wall when it tilts)
 *   3. glass shell         — near-black, low alpha: env reflections only, no
 *                            diffuse (a white shell lit by the key light was
 *                            what read as a grey plastic slab)
 *   4. highlight shader    — additive softbox strips + fresnel rim, fixed to
 *                            the view like a real reflection
 */

export type BottleSpec = {
  accent: string;
  concentration: string;
  /** Scent name and size, printed on the label (both live in lib/products.ts). */
  name: string;
  volume: string;
  /** squash/stretch of the silhouette per scent */
  proportion?: { x: number; y: number; z: number };
};

export type Bottle = {
  /** World transform root — position/scale set by the stage. */
  root: THREE.Group;
  /** Pitch/roll (drag tilt) applied here, around the bottle's base. */
  tilt: THREE.Group;
  /** Yaw (turntable) applied here. */
  yaw: THREE.Group;
  /** Static group holding the liquid mesh (the surface moves, not the mesh). */
  liquid: THREE.Group;
  setLiquidTilt: (x: number, z: number) => void;
  setFill: (t: number) => void;
  /** 0 = cap seated,1 = lifted clear of the neck (atelier seal state). */
  setCapLift: (t: number) => void;
  /** Swap the glass's environment (live fluid grab); null restores the
   *  scene's RoomEnvironment PMREM. */
  setEnvMap: (tex: THREE.Texture | null) => void;
  dispose: () => void;
};

const CAP_DARK = '#161514';

/** Body profile (radius, height) — base at y=0, lip at y≈0.865. */
const BODY_PROFILE: [number, number][] = [
  [0.0, 0.0],
  [0.2, 0.0],
  [0.265, 0.006],
  [0.292, 0.022],
  [0.3, 0.05],
  [0.3, 0.5],
  [0.297, 0.555],
  [0.285, 0.6],
  [0.255, 0.645],
  [0.21, 0.683],
  [0.155, 0.71],
  [0.118, 0.726],
  [0.102, 0.742],
  [0.1, 0.77],
  [0.1, 0.84],
  [0.108, 0.852],
  [0.108, 0.864],
  [0.098, 0.866],
];

/**
 * Inside of the glass: the body profile inset ~0.008 and starting above the
 * thick glass base. The liquid is this shape, cut by the surface plane, so it
 * always hugs the wall — at any tilt.
 */
const LIQUID_PROFILE: [number, number][] = [
  [0.0, 0.05],
  [0.19, 0.05],
  [0.26, 0.058],
  [0.284, 0.075],
  [0.292, 0.11],
  [0.292, 0.5],
  [0.289, 0.555],
  [0.277, 0.6],
  [0.247, 0.645],
  [0.203, 0.683],
  [0.15, 0.71],
  [0.113, 0.726],
  [0.095, 0.748],
  [0.093, 0.78],
];

/** Level of the surface at fill = 0 / fill = 1 (just into the shoulder). */
const LEVEL_MIN = 0.07;
const LEVEL_MAX = 0.585;

/** Cap profile — rounded-top cylinder that sits over the neck. */
const CAP_PROFILE: [number, number][] = [
  [0.0, 1.0],
  [0.055, 1.0],
  [0.095, 0.992],
  [0.118, 0.975],
  [0.126, 0.952],
  [0.126, 0.862],
  [0.119, 0.855],
  [0.1, 0.852],
  [0.0, 0.852],
];

function lathe(profile: [number, number][], segments: number): THREE.BufferGeometry {
  return new THREE.LatheGeometry(
    profile.map(([x, y]) => new THREE.Vector2(x, y)),
    segments
  );
}

const LABEL_INK = '#0e0d0c';
const LABEL_BONE = '#e8e2d8';
const LABEL_W = 1024;
const LABEL_H = 496;

/**
 * next/font gives each family a hashed name, so a literal "Instrument Serif"
 * in canvas never matched (the old label silently fell back to a system font).
 * Read the real family list from the CSS variables on <html> instead.
 */
function fontFamilies(): { serif: string; mono: string } {
  const cs = getComputedStyle(document.documentElement);
  const pick = (v: string, fb: string) => cs.getPropertyValue(v).trim() || fb;
  return {
    serif: pick('--font-instrument-serif', '"Instrument Serif", Georgia, serif'),
    mono: pick('--font-plex-mono', '"IBM Plex Mono", ui-monospace, monospace'),
  };
}

type TrackedCtx = CanvasRenderingContext2D & { letterSpacing: string };

/** Centred text with tracking; cancels the trailing letter-space so it sits true. */
function trackedText(ctx: CanvasRenderingContext2D, text: string, cx: number, y: number, px: number, em: number) {
  const c = ctx as TrackedCtx;
  let comp = 0;
  try {
    c.letterSpacing = `${(px * em).toFixed(2)}px`;
    comp = (px * em) / 2;
  } catch {
    /* letterSpacing unsupported — plain text still reads */
  }
  ctx.textAlign = 'center';
  ctx.fillText(text, cx + comp, y);
  try {
    c.letterSpacing = '0px';
  } catch {
    /* noop */
  }
}

/** The V-vessel mark (same geometry as the header wordmark). */
function drawMark(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, color: string) {
  const k = w / MARK_W;
  ctx.save();
  ctx.translate(cx - w / 2, cy - (MARK_H * k) / 2);
  ctx.scale(k, k);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const [A, B, C] = MARK_OUTLINE;
  // liquid, clipped to the glass
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(A[0], A[1]);
  ctx.lineTo(B[0], B[1]);
  ctx.lineTo(C[0], C[1]);
  ctx.closePath();
  ctx.clip();
  ctx.translate(MARK_W / 2, MARK_LEVEL_Y);
  ctx.rotate((MARK_TILT_DEG * Math.PI) / 180);
  ctx.fillRect(-MARK_W, 0, MARK_W * 2, MARK_H);
  ctx.restore();
  ctx.lineWidth = MARK_STROKE_L;
  ctx.beginPath();
  ctx.moveTo(A[0], A[1]);
  ctx.lineTo(B[0], B[1]);
  ctx.stroke();
  ctx.lineWidth = MARK_STROKE_R;
  ctx.beginPath();
  ctx.moveTo(B[0], B[1]);
  ctx.lineTo(C[0], C[1]);
  ctx.stroke();
  ctx.lineWidth = MARK_SERIF_STROKE;
  for (const [x1, x2] of MARK_SERIFS) {
    ctx.beginPath();
    ctx.moveTo(x1, A[1]);
    ctx.lineTo(x2, A[1]);
    ctx.stroke();
  }
  ctx.restore();
}

function labelFrame(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = LABEL_INK;
  ctx.fillRect(0, 0, LABEL_W, LABEL_H);
  ctx.strokeStyle = 'rgba(232,226,216,0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, LABEL_W - 48, LABEL_H - 48);
}

/**
 * Front label, top to bottom: house mark · scent name (the one big thing) ·
 * accent rule · concentration and size · place. Everything printed is product
 * data (lib/products.ts) or the house line already used across the site.
 */
function drawFront(c: HTMLCanvasElement, spec: BottleSpec) {
  const ctx = c.getContext('2d')!;
  const { serif, mono } = fontFamilies();
  labelFrame(ctx);

  drawMark(ctx, LABEL_W / 2, 92, 44, LABEL_BONE);

  // name — shrink to fit so "Undertow" never crowds the frame
  let size = 188;
  ctx.fillStyle = LABEL_BONE;
  ctx.font = `400 ${size}px ${serif}`;
  const maxW = LABEL_W - 220;
  const w = ctx.measureText(spec.name).width;
  if (w > maxW) size = Math.floor(size * (maxW / w));
  ctx.font = `400 ${size}px ${serif}`;
  ctx.textAlign = 'center';
  ctx.fillText(spec.name, LABEL_W / 2, 282);

  ctx.fillStyle = spec.accent;
  ctx.fillRect(LABEL_W / 2 - 56, 320, 112, 4);

  ctx.fillStyle = LABEL_BONE;
  ctx.font = `500 31px ${mono}`;
  trackedText(ctx, `${spec.concentration.toUpperCase()}  ·  ${spec.volume.toUpperCase()}`, LABEL_W / 2, 382, 31, 0.14);

  ctx.globalAlpha = 0.62;
  ctx.font = `400 22px ${mono}`;
  trackedText(ctx, 'GRASSE & LISBON', LABEL_W / 2, 438, 22, 0.28);
  ctx.globalAlpha = 1;
}

/** Back panel — quieter: the mark large, the house, the size. */
function drawBack(c: HTMLCanvasElement, spec: BottleSpec) {
  const ctx = c.getContext('2d')!;
  const { serif, mono } = fontFamilies();
  labelFrame(ctx);
  drawMark(ctx, LABEL_W / 2, 176, 96, LABEL_BONE);
  ctx.fillStyle = LABEL_BONE;
  ctx.font = `400 84px ${serif}`;
  trackedText(ctx, 'VESSEL', LABEL_W / 2, 336, 84, 0.22);
  ctx.fillStyle = spec.accent;
  ctx.fillRect(LABEL_W / 2 - 40, 372, 80, 3);
  ctx.fillStyle = LABEL_BONE;
  ctx.globalAlpha = 0.7;
  ctx.font = `400 24px ${mono}`;
  trackedText(ctx, `PARFUMS  ·  ${spec.volume.toUpperCase()}`, LABEL_W / 2, 426, 24, 0.24);
  ctx.globalAlpha = 1;
}

/** Blend a #rrggbb with white/black in JS (mirrors CSS color-mix usage). */
function mix(hex: string, other: string, t: number): string {
  const a = new THREE.Color(hex);
  const b = new THREE.Color(other);
  return `#${a.lerp(b, t).getHexString()}`;
}

/** Soft radial falloff used for the light pool under the bottle. */
function poolTexture(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return c;
}

export function buildBottle(spec: BottleSpec): Bottle {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(o: T): T => {
    disposables.push(o);
    return o;
  };

  const root = new THREE.Group();
  const tilt = new THREE.Group(); // pivot at the base
  const yaw = new THREE.Group();
  root.add(tilt);
  tilt.add(yaw);

  const p = spec.proportion ?? { x: 1, y: 1, z: 1 };

  // ── 1 · Back-face tint ───────────────────────────────────
  const glassGeo = track(lathe(BODY_PROFILE, 72));
  const backMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x05080a,
      transparent: true,
      opacity: 0.3,
      side: THREE.BackSide,
      depthWrite: false,
    })
  );
  const back = new THREE.Mesh(glassGeo, backMat);
  back.renderOrder = 1;
  yaw.add(back);

  // ── 2 · Liquid ───────────────────────────────────────────
  // One opaque mesh in the tilt frame (it never rotates itself). The surface
  // is a world-space plane the shader cuts against, so tilt/slosh only change
  // four uniforms. Front faces get depth shading; back faces seen through the
  // cut ARE the surface, so they take the lighter surface colour.
  const liquid = new THREE.Group();
  tilt.add(liquid);
  const liquidGeo = track(lathe(LIQUID_PROFILE, 72));
  const accentCol = new THREE.Color(spec.accent);
  const liquidMat = track(
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: accentCol.clone() },
        uSurface: { value: new THREE.Color(mix(spec.accent, '#ffffff', 0.22)) },
        uMeniscus: { value: new THREE.Color(mix(spec.accent, '#ffffff', 0.7)) },
        uPlane: { value: new THREE.Vector4(0, 1, 0, -LEVEL_MAX) },
      },
      vertexShader: /* glsl */ `
        varying vec3 vW;
        void main() {
          vec4 w = modelMatrix * vec4(position, 1.0);
          vW = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform vec3 uSurface;
        uniform vec3 uMeniscus;
        uniform vec4 uPlane;
        varying vec3 vW;
        void main() {
          // signed depth below the surface, world units (>0 = inside liquid)
          float d = -(dot(uPlane.xyz, vW) + uPlane.w);
          if (d < 0.0) discard;
          vec3 col;
          if (gl_FrontFacing) {
            float depth = smoothstep(0.0, 0.45, d);
            col = mix(uColor * 1.1, uColor * 0.66, depth);
          } else {
            col = uSurface;
          }
          // thin bright meniscus that follows the cut exactly
          float edge = 1.0 - smoothstep(0.0, 0.014, d);
          col = mix(col, uMeniscus, edge * 0.85);
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }
      `,
    })
  );
  const pool = new THREE.Mesh(liquidGeo, liquidMat);
  liquid.add(pool);

  // ── 3 · Glass shell ──────────────────────────────────────
  // Near-black diffuse so the shell contributes reflections, not a grey film.
  const glassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0a0d10,
      transparent: true,
      opacity: 0.16,
      roughness: 0.03,
      metalness: 0,
      ior: 1.5,
      reflectivity: 0.5,
      clearcoat: 0.6,
      clearcoatRoughness: 0.04,
      envMapIntensity: 0.55,
      side: THREE.FrontSide,
      depthWrite: false,
    })
  );
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.renderOrder = 3;
  yaw.add(glass);

  // Thick glass base — a slab under the liquid with a bright top edge, so the
  // bottle stands on glass instead of liquid ending in a bare disc.
  const baseGeo = track(new THREE.CylinderGeometry(0.288, 0.276, 0.05, 64));
  const baseMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xbfd9e2,
      transparent: true,
      opacity: 0.2,
      roughness: 0.05,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      envMapIntensity: 0.8,
      depthWrite: false,
    })
  );
  const base = new THREE.Mesh(baseGeo, baseMat);
  base.position.y = 0.025;
  base.renderOrder = 3;
  yaw.add(base);

  // ── 4 · Highlights (additive, view-fixed softbox strips + rim) ──
  const rimGeo = track(glassGeo.clone());
  const rimMat = track(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      uniforms: {
        uColor: { value: new THREE.Color('#f4f0ea') },
        uPower: { value: 2.8 },
        uStrength: { value: 0.3 },
      },
      vertexShader: /* glsl */ `
        varying vec3 vN;
        varying vec3 vV;
        varying float vY;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * normal);
          vV = normalize(-mv.xyz);
          vY = position.y;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vN;
        varying vec3 vV;
        varying float vY;
        uniform vec3 uColor;
        uniform float uPower;
        uniform float uStrength;
        void main() {
          vec3 n = normalize(vN);
          float fres = pow(1.0 - clamp(abs(dot(n, normalize(vV))), 0.0, 1.0), uPower);
          // vertical softbox strips: fixed in view space, fading over the
          // shoulder and the base so they sit on the straight wall
          float mask = smoothstep(0.07, 0.17, vY) * (1.0 - smoothstep(0.5, 0.68, vY));
          float s1 = 1.0 - smoothstep(0.015, 0.075, abs(n.x + 0.58));
          float s2 = 1.0 - smoothstep(0.008, 0.04, abs(n.x - 0.8));
          float shoulder = (1.0 - smoothstep(0.02, 0.2, abs(n.x + 0.2))) *
            smoothstep(0.52, 0.6, vY) * (1.0 - smoothstep(0.66, 0.72, vY));
          float a = fres * uStrength + mask * (s1 * 0.5 + s2 * 0.26) + shoulder * 0.22;
          gl_FragColor = vec4(uColor, clamp(a, 0.0, 0.85));
        }
      `,
    })
  );
  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.scale.setScalar(1.004);
  rim.renderOrder = 4;
  yaw.add(rim);

  // ── Collar + cap ─────────────────────────────────────────
  const collarGeo = track(new THREE.TorusGeometry(0.106, 0.015, 12, 56));
  const collarMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(mix(spec.accent, CAP_DARK, 0.62)),
      metalness: 0.85,
      roughness: 0.32,
      envMapIntensity: 1.1,
    })
  );
  const collar = new THREE.Mesh(collarGeo, collarMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.853;
  yaw.add(collar);

  const capGeo = track(lathe(CAP_PROFILE, 56));
  const capMat = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(CAP_DARK),
      roughness: 0.34,
      metalness: 0.12,
      clearcoat: 0.7,
      clearcoatRoughness: 0.2,
      envMapIntensity: 0.9,
      // The cap is a thin lathe shell; one-sided, it let you look straight
      // through its skirt into the neck when the bottle tips toward camera.
      side: THREE.DoubleSide,
    })
  );
  const cap = new THREE.Mesh(capGeo, capMat);
  yaw.add(cap);

  // Dark stopper inside the neck: whatever the camera can see down the neck
  // opening (the lip, the liquid's open top) reads as a seated stopper.
  const plugGeo = track(new THREE.CylinderGeometry(0.092, 0.092, 0.08, 32));
  const plugMat = track(new THREE.MeshStandardMaterial({ color: new THREE.Color(CAP_DARK), roughness: 0.6 }));
  const plug = new THREE.Mesh(plugGeo, plugMat);
  plug.position.y = 0.83;
  yaw.add(plug);

  // ── Label (canvas textures on hugging cylinder segments) ──
  // Front and back are different panels. Fonts may not be decoded the first
  // time the bottle is built, so the textures are redrawn once they are.
  const frontCanvas = document.createElement('canvas');
  const backCanvas = document.createElement('canvas');
  frontCanvas.width = backCanvas.width = LABEL_W;
  frontCanvas.height = backCanvas.height = LABEL_H;
  const frontTex = track(new THREE.CanvasTexture(frontCanvas));
  const backTex = track(new THREE.CanvasTexture(backCanvas));
  for (const t of [frontTex, backTex]) {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
  }
  const paintLabels = () => {
    drawFront(frontCanvas, spec);
    drawBack(backCanvas, spec);
    frontTex.needsUpdate = true;
    backTex.needsUpdate = true;
  };
  paintLabels();
  let alive = true;
  if (typeof document !== 'undefined' && document.fonts) {
    const { serif, mono } = fontFamilies();
    void Promise.all([
      document.fonts.load(`400 80px ${serif}`),
      document.fonts.load(`500 28px ${mono}`),
    ])
      .then(() => {
        if (alive) paintLabels();
      })
      .catch(() => {});
  }
  const labelMat = (map: THREE.Texture) =>
    track(
      new THREE.MeshStandardMaterial({
        map,
        roughness: 0.5,
        metalness: 0,
        envMapIntensity: 0.45,
        side: THREE.FrontSide,
      })
    );
  // 1.5 rad × 0.304 radius ≈ 0.456 wide, 0.22 tall → the same ~2.07 aspect as
  // the 1024×496 canvas, so type is not stretched.
  const segGeo = track(new THREE.CylinderGeometry(0.304, 0.304, 0.22, 48, 1, true, -0.75, 1.5));
  const LABEL_Y = 0.3;
  const labelFront = new THREE.Mesh(segGeo, labelMat(frontTex));
  labelFront.position.y = LABEL_Y;
  labelFront.renderOrder = 2;
  yaw.add(labelFront);
  const labelBack = new THREE.Mesh(segGeo, labelMat(backTex));
  labelBack.position.y = LABEL_Y;
  labelBack.rotation.y = Math.PI;
  labelBack.renderOrder = 2;
  yaw.add(labelBack);

  // ── Light pool: the glass throws coloured light on the surface it stands
  // on. Additive, so it reads on the near-black page (a dark shadow would not).
  const poolTex = track(new THREE.CanvasTexture(poolTexture()));
  // Radius stays inside the slot's width (the camera frames the bottle at
  // ~0.42·scale either side), and the gradient reaches 0 at the rim — so the
  // scissor edge never shows as a rectangle.
  const spreadR = 0.4 * Math.max(p.x, p.z);
  const poolGeo = track(new THREE.CircleGeometry(spreadR, 48));
  const poolMat = track(
    new THREE.MeshBasicMaterial({
      map: poolTex,
      color: new THREE.Color(spec.accent),
      transparent: true,
      opacity: 0.38,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  const glow = new THREE.Mesh(poolGeo, poolMat);
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = -0.004;
  glow.renderOrder = 0;
  root.add(glow);

  tilt.scale.set(p.x, p.y, p.z);

  // ── Surface plane ────────────────────────────────────────
  let level = LEVEL_MAX;
  let tiltX = 0;
  let tiltZ = 0;
  const nLocal = new THREE.Vector3();
  const pLocal = new THREE.Vector3();
  const plane = new THREE.Plane();
  const euler = new THREE.Euler();

  const updatePlane = () => {
    // Surface normal in the tilt frame: up, rotated by the slosh angles.
    euler.set(tiltX, 0, tiltZ, 'XYZ');
    nLocal.set(0, 1, 0).applyEuler(euler);
    pLocal.set(0, level, 0);
    plane.setFromNormalAndCoplanarPoint(nLocal, pLocal);
    root.updateMatrixWorld(true);
    plane.applyMatrix4(tilt.matrixWorld); // handles the non-uniform scale
    const u = liquidMat.uniforms.uPlane.value as THREE.Vector4;
    u.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
  };
  updatePlane();

  return {
    root,
    tilt,
    yaw,
    liquid,
    setLiquidTilt: (x, z) => {
      tiltX = x;
      tiltZ = z;
      updatePlane();
    },
    setFill: (t) => {
      const k = THREE.MathUtils.clamp(t, 0.06, 1);
      level = LEVEL_MIN + (LEVEL_MAX - LEVEL_MIN) * k;
      updatePlane();
    },
    setCapLift: (t) => {
      cap.position.y = THREE.MathUtils.clamp(t, 0, 1) * 0.17;
    },
    setEnvMap: (tex) => {
      glassMat.envMap = tex;
      glassMat.needsUpdate = true;
      baseMat.envMap = tex;
      baseMat.needsUpdate = true;
      capMat.envMap = tex;
      capMat.needsUpdate = true;
    },
    dispose: () => {
      alive = false;
      for (const d of disposables) d.dispose();
    },
  };
}

/** Per-scent silhouette proportions (kept subtle — same family of bottles). */
export const PROPORTIONS: Record<string, { x: number; y: number; z: number }> = {
  still: { x: 1, y: 1, z: 1 },
  amber: { x: 1.16, y: 0.85, z: 1.16 },
  undertow: { x: 0.93, y: 1.07, z: 0.93 },
};
