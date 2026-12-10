import { defineModule } from "@plugse/platform/module";

export default defineModule({
  key: "triagem-ia",
  name: "Triagem por IA explicável",
  description:
    "Lê o currículo e gera nota de 0 a 100 com pontos fortes, lacunas e perguntas, sempre com revisão humana (M3).",
  quotas: {
    triagens: { period: "month", description: "Candidaturas triadas pela IA no mês" },
  },
  permissions: ["triagem:revisar"],
});
