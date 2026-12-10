# ADR-002: Provedor de IA, banco de dados e login

- Status: aceita
- Data: 09/12/2026
- Decisor: Fernando

## Contexto

O piloto precisa de IA para extração do currículo, score explicável, assistente de vaga e embeddings (busca semântica). Também precisa de Postgres com pgvector e de login simples para PMEs. O PRD deixava em aberto "Gemini ou OpenAI" e não definia o provedor do banco nem do login.

## Decisão

1. **IA: Gemini, atrás de uma interface própria.**
   - Todo código de produto chama apenas `ai.extract`, `ai.generate` e `ai.embed` (issue #11). Nenhum módulo importa o SDK do provedor diretamente.
   - Implementação inicial com o SDK `@google/genai`. O modelo de cada tarefa fica em configuração, não no código, para trocar de modelo ou de provedor sem mexer nos módulos.
   - Embeddings: modelo de embeddings do Gemini com `output_dimensionality = 1536`, o que bate com a coluna `vector(1536)` do schema.
   - Cada chamada registra modelo, tokens e custo estimado, e grava `LgpdAuditLog` quando envolve candidato.
   - Motivo: menor custo por triagem entre os provedores avaliados e dimensionalidade de embedding configurável. A interface mantém a OpenAI como alternativa sem retrabalho.

2. **Banco: Neon (Postgres gerenciado com pgvector).**
   - Branches do Neon dão um banco isolado por ambiente e por PR (ver issue #9).
   - Acesso pelo Prisma com o driver adapter do Neon em produção e Postgres local no Docker em desenvolvimento.
   - Motivo: login e storage já são resolvidos por outros serviços, então o Supabase seria usado só como banco; o Neon é mais simples e as branches resolvem os ambientes.

3. **Login: Better Auth, com link mágico por e-mail.**
   - Tabelas de sessão e conta no próprio Postgres, via adaptador Prisma.
   - E-mails enviados pelo Resend.
   - Motivo: sem custo por usuário ativo, dados no nosso banco (LGPD) e MFA disponível para a fase 3.

## Consequências

- Trocar de provedor de IA exige só uma nova implementação da interface e mudança de configuração.
- Mudar a dimensão do embedding exige migration e reprocessamento dos vetores; por isso fica fixada em 1536.
- Chaves de IA separadas por ambiente, com limite de gasto configurado no console do Google.
