import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/storage-rules/**/*.test.ts"],
    environment: "node",
    hookTimeout: 20_000,
    testTimeout: 20_000,
    maxWorkers: 1,
  },
});
