# Escopo do MVP (piloto)

Fonte: PRD V1.5 (Google Drive, pasta "01 - Plano Mestre e Arquitetura"), recortado em 09/12/2026.
Plano completo, com roadmap e justificativas: https://claude.ai/artifact/UZoBqTz42kxPwfY5avuqpQ

Este arquivo é a referência do que está sendo construído agora. Se algo não está aqui, não entra no piloto.

## Objetivo do piloto

Uma PME cria conta, publica a primeira vaga e recebe candidatos em menos de 10 minutos; a equipe revisa a triagem explicável da IA, move os candidatos no Kanban e cada candidato recebe retorno por e-mail.

**Portão de saída:** 5 empresas reais publicaram vagas, receberam candidatos e revisaram a triagem.

## Dentro do piloto

| Módulo         | Entra                                                                                                                                                    | Fica para depois                                |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| M1 Vagas       | Cadastro de vaga, assistente de IA, página de carreiras, link curto, QR, compartilhar no WhatsApp (wa.me), vaga confidencial, salário oculto, regimes BR | Feed XML, importação CSV, modo redirecionamento |
| M2 Candidatura | Formulário web sem login com PDF, consentimento LGPD, página de acompanhamento                                                                           | WhatsApp conversacional (F2)                    |
| M3 Triagem IA  | Leitura do PDF, score 0–100 com pontos fortes, lacunas e perguntas, revisão humana, log LGPD, embedding gravado                                          | Talent Rediscovery (F2)                         |
| M4 Kanban      | Etapas fixas, comentários, retorno automático por e-mail com templates                                                                                   | Avisos por WhatsApp, etapas por vaga            |
| Base           | Login por link mágico, empresa, convite de equipe (Owner, Admin, Recruiter), isolamento por empresa, sistema de módulos, termos e privacidade            | Hiring Manager, BPO multi-CNPJ, MFA (F3)        |

Cobrança no piloto é manual (link Asaas/Pix); o módulo de billing é da F2.

## Decisões

- Desenvolvimento: Fernando com agentes de IA (Claude Code e Antigravity). Ver `AGENTS.md`.
- WhatsApp API fora do piloto.
- Arquitetura modular por plano: `docs/adr/001-arquitetura-modular.md`.
- Provedor de IA, banco e login: `docs/adr/002-ia-e-banco.md` (Gemini atrás de interface; Neon; Better Auth).

## Backlog

Milestones "F0 Fundação" e "F1 Piloto" no GitHub; labels `mod:*` indicam o módulo de cada issue.
