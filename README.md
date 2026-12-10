# Plugse

ATS com IA para PMEs brasileiras e consultorias de RH. "Gente certa, vaga certa."

## Como rodar

Requisitos: Node 22 e pnpm 10 (`corepack enable`).

```bash
pnpm install
docker compose up -d                       # Postgres 16 + pgvector
cp packages/db/.env.example packages/db/.env
cp apps/web/.env.example apps/web/.env.local   # preencha BETTER_AUTH_SECRET
pnpm db:deploy && pnpm db:seed             # migrations e dados fictícios
pnpm dev          # app em http://localhost:3000
pnpm lint && pnpm typecheck && pnpm test
pnpm build
```

Login local: em `/entrar`, digite qualquer e-mail. Sem `RESEND_API_KEY`, o link de acesso aparece no terminal do `pnpm dev`. Convites da equipe funcionam do mesmo jeito.

O CI (GitHub Actions, `.github/workflows/ci.yml`) roda validação do schema, migrations num Postgres com pgvector, formatação, lint, typecheck, testes e build em todo PR e em push na `main`.

## Estrutura

- `apps/web` — app Next.js (App Router, TypeScript strict).
- `packages/db` — Prisma 7, schema em `prisma/schema/` (um arquivo por módulo), migrations e seed. `pnpm db:migrate` cria migration nova; `pnpm db:check` confere se migrations e schema batem.
- `apps/web/src/modules/core/equipe` — empresa, equipe, papéis e convites (issue #6). Login com link mágico pelo Better Auth em `apps/web/src/auth/`.
- `packages/platform` — sistema de módulos por plano (ADR-001): registro, direitos efetivos, `requireModule`, cotas e catálogo de planos.
- `packages/config` — configurações compartilhadas de TypeScript e ESLint.
- `docs/mvp.md` — escopo do piloto (o que está sendo construído agora).
- `docs/adr/` — decisões de arquitetura (ADR-001: módulos ligados por plano).
- `AGENTS.md` — regras para agentes de código (Claude Code, Antigravity). `CLAUDE.md` aponta para ele.
- `brand/` — marca v1.0: logos (SVG em curvas e PNG), `tokens.json` do design system, manual da marca (`brand/README.md`) e o gerador dos logos (`brand/scripts/logo.py`).

Backlog: milestones e issues do GitHub (F0 Fundação, F1 Piloto, F2 Tração, F3 Diferenciação).

Documentação de estratégia (PRD completo, mercado, modelo financeiro) fica no Google Drive, pasta "PlugSE - ATS".
