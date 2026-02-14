import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    root: path.resolve(__dirname),
    environment: "node",
    globals: true,
    include: ["test/**/*.{test,spec}.{ts,tsx}"],
    setupFiles: ["./test/setup.ts"],
    testTimeout: 30000,
  },
  resolve: {
    alias: {
      "@server": path.resolve(__dirname, "./src"),
      "@shared": path.resolve(__dirname, "../packages/shared"),
    },
  },
});
