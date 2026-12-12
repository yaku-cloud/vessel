declare module 'webgl-fluid' {
  export type FluidRgb = { r: number; g: number; b: number };

  export interface FluidConfig {
    TRIGGER?: 'hover' | 'click';
    IMMEDIATE?: boolean;
    AUTO?: boolean;
    INTERVAL?: number;
    SIM_RESOLUTION?: number;
    DYE_RESOLUTION?: number;
    CAPTURE_RESOLUTION?: number;
    DENSITY_DISSIPATION?: number;
    VELOCITY_DISSIPATION?: number;
    PRESSURE?: number;
    PRESSURE_ITERATIONS?: number;
    CURL?: number;
    SPLAT_RADIUS?: number;
    SPLAT_FORCE?: number;
    SPLAT_COUNT?: number;
    /** 0–1 rgb used directly as the dye colour. Overrides COLORFUL. */
    SPLAT_COLOR?: FluidRgb;
    SHADING?: boolean;
    COLORFUL?: boolean;
    COLOR_UPDATE_SPEED?: number;
    PAUSED?: boolean;
    /** 0–255 rgb */
    BACK_COLOR?: FluidRgb;
    TRANSPARENT?: boolean;
    BLOOM?: boolean;
    BLOOM_ITERATIONS?: number;
    BLOOM_RESOLUTION?: number;
    BLOOM_INTENSITY?: number;
    BLOOM_THRESHOLD?: number;
    BLOOM_SOFT_KNEE?: number;
    SUNRAYS?: boolean;
    SUNRAYS_RESOLUTION?: number;
    SUNRAYS_WEIGHT?: number;
  }

  export default function WebGLFluid(
    canvas: HTMLCanvasElement,
    config?: FluidConfig
  ): void;
}
