import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // three.js trabaja mutando objetos (cámara, materiales, texturas): es el patrón normal de R3F.
    files: ["src/components/room/**/*.tsx"],
    rules: { "react-hooks/immutability": "off" },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "modelo/**", "test-results/**", "playwright-report/**"]),
]);

export default eslintConfig;
