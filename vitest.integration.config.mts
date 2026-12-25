import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const fromRoot = (path: string): string =>
  fileURLToPath(new URL(path, import.meta.url));

// Тести сервісів і API з тимчасовою MongoDB
export default defineConfig({
  resolve: {
    alias: {
      "@": fromRoot("./src"),
      // server-only кидає помилку поза Next.js, у тестах він не потрібен
      "server-only": fromRoot("./src/test/server-only.ts"),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.int.test.ts"],
    globalSetup: ["src/test/mongo-global-setup.ts"],
    setupFiles: ["src/test/mongo-setup.ts"],
    // Перший запуск завантажує MongoDB, це може тривати хвилину-дві
    hookTimeout: 180_000,
    testTimeout: 30_000,
  },
});
