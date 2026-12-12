import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Scratch fragments, kept at the root until they are deleted.
    "FLUID-CANVAS.tsx",
    "PourTransition.ts",
    "fluid-presets.ts",
    "anysection.tsx",
    "How to call it from a product card.tsx",
    // Vendored third-party build (MIT, license alongside) — patched by hand,
    // minified style; not linted.
    "components/fluid/vendor/webgl-fluid.mjs",
  ]),
]);

export default eslintConfig;
