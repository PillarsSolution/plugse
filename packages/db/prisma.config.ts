import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx src/seed.ts",
  },
  datasource: {
    // Opcional para `prisma generate` e `validate`; obrigatório para migrations (veja .env.example).
    // Na Vercel, o Neon entrega DATABASE_URL com pooler e DATABASE_URL_UNPOOLED direta;
    // migrations precisam da conexão direta (docs/ambientes.md).
    url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? "",
    // Só para `pnpm db:check` (comparar migrations com o schema).
    shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL,
  },
});
