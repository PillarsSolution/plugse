// Registro de exemplo usado só nos testes deste pacote.
import { createRegistry, defineModule } from "./module";

export const testRegistry = createRegistry([
  defineModule({
    key: "core",
    name: "Núcleo",
    description: "Sempre ligado",
    alwaysOn: true,
    quotas: { vagasAtivas: { period: "total", description: "Vagas ativas" } },
  }),
  defineModule({
    key: "triagem-ia",
    name: "Triagem por IA",
    description: "M3",
    quotas: { triagens: { period: "month", description: "Triagens por mês" } },
  }),
  defineModule({
    key: "feedback-auto",
    name: "Retorno automático",
    description: "M4",
  }),
  defineModule({
    key: "banco-talentos",
    name: "Banco de talentos",
    description: "Depende da triagem",
    dependsOn: ["triagem-ia"],
  }),
]);
