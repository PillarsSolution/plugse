# Plugse

ATS com IA para PMEs brasileiras e consultorias de RH. "Gente certa, vaga certa."

## Como rodar

Requisitos: Node 22 e pnpm 10 (`corepack enable`).

```bash
pnpm install
pnpm dev          # app em http://localhost:3000
pnpm lint && pnpm typecheck && pnpm test
pnpm build
```

O CI (GitHub Actions, `.github/workflows/ci.yml`) roda formatação, lint, typecheck, testes e build em todo PR e em push na `main`. A validação do schema Prisma entra junto com o `packages/db` (#4).

## Estrutura

- `apps/web` — app Next.js (App Router, TypeScript strict).
- `packages/config` — configurações compartilhadas de TypeScript e ESLint.
- `docs/mvp.md` — escopo do piloto (o que está sendo construído agora).
- `docs/adr/` — decisões de arquitetura (ADR-001: módulos ligados por plano).
- `AGENTS.md` — regras para agentes de código (Claude Code, Antigravity). `CLAUDE.md` aponta para ele.
- `brand/` — marca v1.0: logos (SVG em curvas e PNG), `tokens.json` do design system, manual da marca (`brand/README.md`) e o gerador dos logos (`brand/scripts/logo.py`).

Backlog: milestones e issues do GitHub (F0 Fundação, F1 Piloto, F2 Tração, F3 Diferenciação).

Documentação de estratégia (PRD completo, mercado, modelo financeiro) fica no Google Drive, pasta "PlugSE - ATS".
