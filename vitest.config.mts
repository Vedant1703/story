import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // Mirrors the paths in tsconfig.json.
    alias: {
      "@": fileURLToPath(new URL("./", import.meta.url)),
      "#content": fileURLToPath(new URL("./.velite/index.js", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.{ts,tsx}"],
  },
});
