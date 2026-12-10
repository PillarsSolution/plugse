# ADR-001: Arquitetura modular com módulos ligados por plano

- Status: aceita
- Data: 09/12/2026
- Decisor: Fernando

## Contexto

O PRD V1.5 descreve 14 módulos e uma escada de planos (Start, Essencial, Pro IA, Scale/BPO). O Fernando quer que cada tipo de assinatura ligue um conjunto diferente de módulos, e que dê para vender módulos como add-on ou liberar um módulo para uma empresa específica (piloto, cortesia) sem deploy.

## Decisão

1. **Cada módulo do produto é um módulo de código** em `apps/web/src/modules/<chave>/`, com um manifesto `module.ts`:

   ```ts
   export default defineModule({
     key: "triagem-ia",
     name: "Triagem por IA explicável",
     dependsOn: ["core"],
     quotas: { triagens: { period: "month" } },
     nav: [/* itens de menu */],
     permissions: ["triagem:revisar"],
     jobs: [/* funções do Inngest */],
   });
   ```

2. **O núcleo (`core`) está sempre ligado:** conta, empresa, equipe, vagas, candidatura, Kanban básico. Todo o resto é ativável.

3. **Direitos ficam no banco, não no código:**
   - `PlanModule`: plano → módulo ligado + limites (ex.: `core.vagasAtivas = 5`, `triagem-ia.triagens = 150`).
   - `OrganizationModule`: exceções por empresa (add-on, piloto, cortesia, data de expiração).
   - Direito efetivo = plano da assinatura + exceções. Calculado por `getEntitlements(orgId)`, com cache curto.

4. **Uma única checagem em todos os pontos de entrada:**
   - Servidor: `requireModule(ctx, "chave")` em server actions, rotas de API e jobs do Inngest.
   - Interface: `<ModuleGate module="chave">` esconde a funcionalidade ou mostra convite para upgrade.
   - Cotas: `consumeQuota(ctx, "triagem-ia", "triagens", 1)`, com contagem por período.

5. **Módulos não importam código uns dos outros.** Conversam por eventos do Inngest (`job.published`, `application.created`, `application.stage_changed`). Um módulo desligado simplesmente não reage aos eventos. Código compartilhado vai para `core` ou para `packages/*`.

6. **Schema por módulo.** Prisma com schema em vários arquivos em `packages/db/prisma/schema/` (`core.prisma`, `triagem-ia.prisma`, ...). Tabelas de um módulo só referenciam tabelas do `core`.

## Módulos iniciais

| Chave            | Módulo do PRD                                                      | Fase  |
| ---------------- | ------------------------------------------------------------------ | ----- |
| `core`           | Conta, vagas (M1 básico), candidatura (M2 web), Kanban (M4 básico) | F0–F1 |
| `triagem-ia`     | M3 triagem explicável                                              | F1    |
| `feedback-auto`  | M4 retorno automático                                              | F1    |
| `multipost`      | M1 feed XML e importação CSV                                       | F2    |
| `banco-talentos` | M11 + Talent Rediscovery                                           | F2    |
| `agendamento`    | M10                                                                | F2    |
| `scorecards`     | M5                                                                 | F2    |
| `onboarding`     | M6                                                                 | F2    |
| `whatsapp`       | M2 conversacional + avisos                                         | F2    |
| `billing`        | M12 (plataforma, não vendido)                                      | F2    |
| `bpo`            | Multi-CNPJ, webhooks, relatórios                                   | F3    |

Módulos da F3 (DISC e desafio, pesos, calibrador, TurboMatch, régua anti-churn) entram no catálogo quando forem construídos.

## Consequências

- Mudar o que um plano inclui é uma alteração de dados, não de código.
- Todo PR que cria funcionalidade precisa dizer a qual módulo ela pertence e passar pela checagem.
- Há um custo inicial (issue #5) antes das funcionalidades da F1, aceito porque evita retrabalho quando o billing (F2) chegar.

## Implementação (issue #5)

- `packages/platform`: `defineModule` e `createRegistry` (valida duplicadas, dependências e ciclos), `resolveEntitlements` (função pura), `getEntitlements`, `requireModule`, `assertModule`, `consumeQuota` (atômico no Postgres, seguro com concorrência) e o catálogo inicial (`catalog.ts`, semeado por `pnpm db:seed` sem sobrescrever ajustes).
- Tabelas em `packages/db/prisma/schema/plataforma.prisma`: `PlanModule`, `OrganizationModule` (com `reason` e `expiresAt`) e `QuotaUsage` (por período, ex.: `2026-12`).
- `apps/web/src/modules/index.ts`: registro dos módulos do app. `apps/web/src/platform/server.ts` traz os atalhos de servidor; `EntitlementsProvider` e `<ModuleGate>` ficam em `apps/web/src/platform/`.
- Componentes de cliente importam só `@plugse/platform/entitlements` e `@plugse/platform/module`, que não tocam no banco.
- Limite de cota ausente no plano significa sem acesso; `null` significa ilimitado.
