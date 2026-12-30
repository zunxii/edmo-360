import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  test: {
    // Bound peak memory when running several independent PostgreSQL instances.
    maxWorkers: 2,
    include: ["tests/**/*.test.ts"],
  },
});
