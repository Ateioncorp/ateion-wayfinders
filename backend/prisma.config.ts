import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seeds/index.ts" },
  // Not env(): that throws when unset, and `prisma generate` must work without a database.
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
