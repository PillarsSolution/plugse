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

## Estrutura

- `apps/web` — app Next.js (App Router, TypeScript strict).
- `packages/config` — configurações compartilhadas de TypeScript e ESLint.

- `brand/` — marca v1.0: logos (SVG em curvas e PNG), `tokens.json` do design system, manual da marca (`brand/README.md`) e o gerador dos logos (`brand/scripts/logo.py`).

Documentação de produto (PRD, modelo financeiro) fica no Google Drive, pasta "PlugSE - ATS".
