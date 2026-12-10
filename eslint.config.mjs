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
    // Skills e rascunhos instalados localmente, fora do código do app:
    ".agents/**",
    ".claude/**",
    ".superpowers/**",
    ".impeccable/**",
    "design/mockups/.taste-skill/**",
    // Mídia gravada pelo driver local de armazenamento:
    ".storage/**",
  ]),
]);

export default eslintConfig;
