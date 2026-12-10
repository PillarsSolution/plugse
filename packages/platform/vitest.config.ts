import { config } from "dotenv";
import { defineConfig } from "vitest/config";

config({ path: "../db/.env" });

export default defineConfig({
  test: { include: ["src/**/*.test.ts"], fileParallelism: false },
});
