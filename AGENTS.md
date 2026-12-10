# Guia para agentes de código (Claude Code, Antigravity e outros)

Leia antes de qualquer tarefa neste repositório.

## O que é

Plugse: ATS com IA para PMEs brasileiras e consultorias de RH. Interface, textos e mensagens ao usuário em português do Brasil. Código, nomes de variáveis e commits podem ser em inglês ou português, mas seja consistente dentro de cada arquivo.

## Onde está o escopo

- `docs/mvp.md`: o que entra no piloto. Não construa nada fora dele sem uma issue.
- `docs/adr/`: decisões de arquitetura. Siga-as; para mudar uma, proponha um novo ADR.
- Cada tarefa é uma issue do GitHub com critérios de aceite. Trabalhe em uma issue por vez.

## Estrutura (alvo)

- `apps/web`: Next.js (App Router, TypeScript strict). Módulos em `src/modules/<chave>/`.
- `packages/db`: Prisma, schema em vários arquivos em `prisma/schema/`, um por módulo.
- `packages/ui`: componentes de interface gerados a partir de `brand/tokens.json`.
- `brand/`: marca e design system de referência. Não edite sem pedido; é mantido pela frente de marca (e espelhado no Google Drive).

## Quem faz o quê (operação entre IAs)

Modelo aprovado pelo Fernando em 10/12/2026.

| Papel                                 | Responsável      | Faz                                                                                                                                                                                                                 |
| ------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dono do produto                       | Fernando         | Decide prioridades, aprova ADRs e faz o merge dos PRs.                                                                                                                                                              |
| Negócio e produto                     | Claude           | Estratégia, posicionamento, regras de negócio e definição de produto. Transforma decisões em issues prontas para construir.                                                                                         |
| Construção dos módulos                | Antigravity      | Desenvolve e mantém os módulos (`apps/web/src/modules/*` e o que cada um precisa no banco e na interface), a partir das issues.                                                                                     |
| Segunda opinião                       | Gemini (pontual) | Consultado quando o Fernando pedir: segunda opinião, análises e frentes específicas de marketing. Não é dono de nenhuma decisão. Lê principalmente o Google Drive.                                                  |
| Revisão técnica e partes transversais | Claude           | Revisa os PRs do Antigravity contra a issue e os ADRs. Cuida de arquitetura, sistema de módulos (`packages/platform`), CI, ambientes, banco compartilhado e LGPD. Também pode escrever código quando fizer sentido. |

**Confirmado em 10/12/2026:** o Claude é o dono de produto, regras de negócio e estratégia. O Gemini não tem papel fixo; entra como segunda opinião quando o Fernando chamar. Por isso a documentação precisa estar sempre atualizada também no Drive (regra 8).

### Regras da operação

1. **O GitHub é a fonte única da verdade.** Decisões ficam em `docs/adr/`, regras neste arquivo, escopo em `docs/mvp.md` e demandas em issues. O que foi combinado só no chat não vale até estar no repositório.
2. **Contrato de entrega.** Uma issue só vai para construção se tiver os quatro campos do template "Demanda": objetivo, critérios de aceite, módulo afetado e fora de escopo. Faltou um, a issue volta para o Claude com a label `precisa-definição`.
3. **Responsável na issue.** A label `agente:antigravity` ou `agente:claude` diz quem está construindo. Só uma por issue.
4. **Um dono por módulo por vez.** Dois agentes nunca mexem no mesmo módulo (`mod:*`) ao mesmo tempo. Antes de começar, confira se não há outra issue aberta e em andamento com a mesma label `mod:*` e outro agente.
5. **Mudança transversal passa pelo Claude.** Se uma issue de módulo precisar mudar `packages/platform`, `packages/db` fora das tabelas do próprio módulo, CI, ambientes ou um ADR, o agente para e abre uma issue separada com `agente:claude`, em vez de mudar por conta própria.
6. **Revisão antes do merge.** Todo PR do Antigravity recebe revisão do Claude (aderência à issue, ADRs, LGPD e testes) antes de o Fernando fazer o merge.
7. **Dúvida de regra de negócio não se resolve no código.** Pergunte na issue e marque `precisa-definição`.
8. **Espelho no Google Drive.** O Drive (pasta "PlugSE - ATS", subpasta "07 - Desenvolvimento") é onde o Gemini e outras pessoas leem. Toda decisão ou documento importante que mudar no repositório (ADRs, `docs/mvp.md`, este modelo de operação, marcos do roadmap) é espelhado lá no mesmo dia, e o documento "Estado atual do desenvolvimento" é atualizado. Responsável: Claude. O repositório continua sendo a fonte da verdade; o Drive é a cópia de leitura.

## Regras técnicas

1. **Módulos:** toda funcionalidade pertence a um módulo (`core` ou ativável). Pontos de entrada de módulos ativáveis chamam `requireModule` (e `consumeQuota` quando há cota), de `apps/web/src/platform/server.ts`; a interface usa `<ModuleGate>`. Componentes de cliente nunca importam `@plugse/platform` raiz, só `@plugse/platform/entitlements`. Módulos não importam código uns dos outros: usam eventos do Inngest. Ver ADR-001.
2. **Isolamento por empresa:** toda página, server action e rota começa com `getOrgContext()` (`apps/web/src/platform/org-context.ts`) e lê e grava dados da empresa só por `ctx.db`, o Prisma restrito à empresa (`withOrganization`, em `packages/db/src/tenant.ts`). `getPrisma()` sem empresa fica para código de plataforma revisado (login, cadastro, convite por token). Todo modelo de dados da empresa tem `organizationId` e entra em `TENANT_MODELS` (um teste confere). Escritas aninhadas e SQL cru não são filtrados: informe o `organizationId` neles.
3. **LGPD:** toda chamada de IA sobre um candidato grava `LgpdAuditLog`. A IA nunca reprova sozinha; mostrar score sempre com pontos fortes, lacunas e perguntas.
4. **Dados pessoais:** não registre nome, e-mail, telefone ou currículo em logs, Sentry ou mensagens de erro.
5. **Cores e fontes:** só pelos tokens; nada de hex no código de componentes.
6. **Testes:** toda issue entrega testes para os critérios de aceite. Rode `pnpm lint && pnpm typecheck && pnpm test` antes de abrir o PR.
7. **Git:** uma branch por issue, PR que fecha a issue (`Closes #N`), squash merge na `main`.
8. **Segredos:** nunca no repositório. Use `.env.local` e documente a variável em `.env.example`.
