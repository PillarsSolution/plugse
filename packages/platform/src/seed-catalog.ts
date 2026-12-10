import { config } from "dotenv";
import { createPrismaClient } from "@plugse/db";

config({ path: "../db/.env" }); // DATABASE_URL local; em outros ambientes vem das variáveis
import { seedPlanCatalog } from "./catalog";

const prisma = createPrismaClient();
seedPlanCatalog(prisma)
  .then((n) => console.warn(`Catálogo de planos: ${n} linhas criadas.`))
  .finally(() => prisma.$disconnect());
