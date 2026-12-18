import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "test/**/*.test.ts"],
    fileParallelism: false,
    setupFiles: ["./test/setup.ts"],
    restoreMocks: true,
    coverage: { include: ["src/**/*.ts"], exclude: ["src/generated/**", "src/**/*.test.ts"] },
  },
});
