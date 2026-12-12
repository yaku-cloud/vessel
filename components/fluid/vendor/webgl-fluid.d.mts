// Types for the vendored, patched webgl-fluid build (see ./webgl-fluid.mjs).
export type WebGLFluidConfig = Record<string, unknown>;

export type WebGLFluidHandle = {
  /** Stop the requestAnimationFrame loop entirely (off-screen / hidden tab). */
  pause(): void;
  /** Restart the loop after pause(). */
  resume(): void;
  /** Stop the loop, clear timers, remove all listeners. Never loses the GL context. */
  destroy(): void;
  readonly paused: boolean;
  readonly destroyed: boolean;
};

export default function WebGLFluid(
  canvas: HTMLCanvasElement,
  config?: WebGLFluidConfig
): WebGLFluidHandle;
