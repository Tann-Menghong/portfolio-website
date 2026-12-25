import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const local = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": local("./src"),
      // Next.js uses this package to keep server code out of the browser. It has nothing to do here.
      "server-only": local("./tests/helpers/empty.ts"),
    },
  },
  test: { include: ["tests/**/*.test.ts"] },
});
