import { fileURLToPath } from "node:url";
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    // Тести з базою запускаються окремо: npm run test:integration
    exclude: [...configDefaults.exclude, "src/**/*.int.test.ts"],
  },
});
