import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

export default defineConfig(
  {
    ignores: [
      "dist/**",
      ".next/**",
      "out/**",
      "next-env.d.ts",
      "public/ocr/**",
      "coverage/**",
      "test-results/**",
      "playwright-report/**",
      "blob-report/**",
      ".cache/**",
      ".vite/**",
      ".vitest/**",
      "playwright/.cache/**",
      "tmp/**",
      "temp/**",
    ],
  },
  {
    files: ["**/*.{js,mjs,cjs,ts,tsx}"],
    extends: [js.configs.recommended],
  },
  {
    files: ["**/*.{ts,tsx}"],
    extends: [tseslint.configs.recommended],
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    languageOptions: { globals: globals.browser },
    // Register only the rules: the package also exports nested legacy configs
    // whose types do not match ESLint 10's flat Plugin.configs contract.
    plugins: { "react-hooks": { rules: reactHooks.rules } },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
    },
  },
  {
    files: ["tests/**/*.ts", "scripts/**/*.mjs", "*.config.{ts,mjs}"],
    languageOptions: { globals: globals.node },
  },
);
