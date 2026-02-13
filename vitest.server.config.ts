import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    environment: "node",
    globals: true,
    include: ["server/**/*.{test,spec}.{ts,tsx}"],
    setupFiles: ["./server/test/setup.ts"],
    testTimeout: 30000,
  },
  resolve: {
    alias: {
      "@server": path.resolve(__dirname, "./server/src"),
      "@shared": path.resolve(__dirname, "./shared"),
    },
  },
});
