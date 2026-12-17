import pluginQuery from "@tanstack/eslint-plugin-query";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";
import { defineConfig, globalIgnores } from "eslint/config";

export default defineConfig([
  globalIgnores([".next/**", "coverage/**", "next-env.d.ts"]),
  ...nextVitals,
  ...nextTypescript,
  ...pluginQuery.configs["flat/recommended"],
]);
