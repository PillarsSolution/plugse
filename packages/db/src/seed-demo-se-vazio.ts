// Roda no build da Vercel (apps/web/vercel.json). Em homologação e previews, cria a
// "Empresa Demo" com dados fictícios se ela ainda não existir. Nunca em produção nem local.
import "dotenv/config";
import { createPrismaClient } from "./client";
import { DEMO_ORG_SLUG, seed } from "./seed";

export function deveSemear(env: Record<string, string | undefined>): boolean {
  const appEnv = env.APP_ENV?.trim().toLowerCase();
  if (appEnv === "producao" || appEnv === "production") return false;
  if (appEnv === "homologacao") return true;
  return env.VERCEL_ENV === "preview";
}

async function main() {
  if (!deveSemear(process.env)) {
    console.warn("Dados de demonstração: não se aplica a este ambiente.");
    return;
  }
  const prisma = createPrismaClient();
  try {
    const existe = await prisma.organization.findUnique({ where: { slug: DEMO_ORG_SLUG } });
    if (existe) {
      console.warn("Dados de demonstração: já existem.");
      return;
    }
    await seed(prisma);
    console.warn("Dados de demonstração: criados.");
  } finally {
    await prisma.$disconnect();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((erro: unknown) => {
    console.error(erro);
    process.exit(1);
  });
}
