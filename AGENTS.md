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

## Regras

1. **Módulos:** toda funcionalidade pertence a um módulo (`core` ou ativável). Pontos de entrada de módulos ativáveis chamam `requireModule` (e `consumeQuota` quando há cota), de `apps/web/src/platform/server.ts`; a interface usa `<ModuleGate>`. Componentes de cliente nunca importam `@plugse/platform` raiz, só `@plugse/platform/entitlements`. Módulos não importam código uns dos outros: usam eventos do Inngest. Ver ADR-001.
2. **Isolamento por empresa:** nunca consulte dados de empresa sem o contexto da organização (`getOrgContext()`). Todo modelo de dados da empresa tem `organizationId`.
3. **LGPD:** toda chamada de IA sobre um candidato grava `LgpdAuditLog`. A IA nunca reprova sozinha; mostrar score sempre com pontos fortes, lacunas e perguntas.
4. **Dados pessoais:** não registre nome, e-mail, telefone ou currículo em logs, Sentry ou mensagens de erro.
5. **Cores e fontes:** só pelos tokens; nada de hex no código de componentes.
6. **Testes:** toda issue entrega testes para os critérios de aceite. Rode `pnpm lint && pnpm typecheck && pnpm test` antes de abrir o PR.
7. **Git:** uma branch por issue, PR que fecha a issue (`Closes #N`), squash merge na `main`.
8. **Segredos:** nunca no repositório. Use `.env.local` e documente a variável em `.env.example`.
