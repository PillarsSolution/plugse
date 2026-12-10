# Ambientes

Decidido na issue #9 (10/12/2026). Quatro ambientes, cada um com banco, chaves e e-mail próprios.

| Ambiente    | Endereço                      | Quando atualiza               | Banco (Neon, São Paulo)                      | E-mail                            |
| ----------- | ----------------------------- | ----------------------------- | -------------------------------------------- | --------------------------------- |
| local       | http://localhost:3000         | na máquina de quem desenvolve | Postgres local                               | aparece no console                |
| preview     | endereço da branch na Vercel  | a cada push num PR            | branch `preview/<branch>` do projeto homolog | só para a lista `EMAIL_ALLOWLIST` |
| homologação | https://homolog.plugse.com.br | a cada merge na `main`        | branch principal do projeto homolog          | só para a lista `EMAIL_ALLOWLIST` |
| produção    | https://app.plugse.com.br     | só por release com tag `v*`   | projeto produção (separado)                  | normal                            |

## Por que dois projetos no Neon

Os previews nascem como cópia da branch principal do projeto. Se produção e previews ficassem no mesmo
projeto, cada PR copiaria dados reais de candidatos para um ambiente de teste, o que a LGPD não permite
sem necessidade. Por isso:

- **plugse-producao**: só produção. Sem integração de previews. Backup por PITR (ver `runbooks/backup-e-restauracao.md`).
- **plugse-homolog**: a branch principal é a homologação, com dados fictícios (a "Empresa Demo", criada sozinha no primeiro build). Cada PR ganha
  uma branch `preview/<branch>` copiada dela, apagada quando a branch do Git some.

Os dois na região **AWS São Paulo (aws-sa-east-1)**, a mesma das funções da Vercel (`gru1`, em `apps/web/vercel.json`).

## Como o código chega em cada ambiente

- **PR aberto** → a Vercel (projeto `plugse-homolog`) cria um preview; a integração do Neon cria a branch do banco
  e injeta `DATABASE_URL`/`DATABASE_URL_UNPOOLED`; o build roda `pnpm db:preparar-ambiente` nela: migrations, catálogo de planos (em todo ambiente, inclusive produção) e, só em homologação e previews, a Empresa Demo se ainda não existir.
- **Merge na `main`** → o mesmo projeto publica em homolog.plugse.com.br e aplica as migrations no banco de homologação.
- **Release** → o Fernando cria uma tag `vX.Y.Z` num commit da `main` (por exemplo, em Releases no GitHub).
  O workflow `.github/workflows/release.yml` pede aprovação no environment `producao` e move a branch `producao`
  para esse commit. O projeto `plugse-producao` só publica essa branch (`apps/web/scripts/vercel-ignorar-build.mjs`).
- **Voltar uma versão** → crie uma tag nova apontando para o commit bom, ou use "Instant Rollback" na Vercel.
  Migrations são sempre aditivas (expandir, migrar, depois contrair) para que voltar o código não quebre o banco.

## Proteções fora da produção

- **Senha**: com `ACESSO_TESTE_SENHA` definida, homologação e previews pedem usuário `plugse` e a senha (`src/proxy.ts`).
  `/api/saude` fica aberto para monitoramento.
- **Faixa no topo** de toda página dizendo o ambiente, e `noindex` para buscadores.
- **E-mail**: fora da produção só sai para endereços de `EMAIL_ALLOWLIST` (e-mails ou `@dominio`, separados por vírgula),
  com o ambiente no assunto. Os demais são descartados e o log registra só o assunto, nunca o destinatário.
- `/dev/ui` e o seed são bloqueados em produção.

## Variáveis por ambiente

Segredos só nas variáveis da Vercel, separados por ambiente. Nunca reaproveite uma chave de produção em teste.

| Variável                                | Preview                   | Homologação                     | Produção                              |
| --------------------------------------- | ------------------------- | ------------------------------- | ------------------------------------- |
| `APP_ENV`                               | (não definir)             | `homologacao`                   | `producao`                            |
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | integração Neon           | integração Neon                 | manual (projeto produção)             |
| `BETTER_AUTH_URL`                       | (não definir)             | `https://homolog.plugse.com.br` | `https://app.plugse.com.br`           |
| `BETTER_AUTH_SECRET`                    | segredo A                 | segredo B                       | segredo C                             |
| `RESEND_API_KEY`                        | chave de teste (opcional) | chave de teste                  | chave de produção                     |
| `EMAIL_FROM`                            | remetente de teste        | remetente de teste              | `Plugse <nao-responda@plugse.com.br>` |
| `EMAIL_ALLOWLIST`                       | `@plugse.com.br,...`      | `@plugse.com.br,...`            | (não definir)                         |
| `ACESSO_TESTE_SENHA`                    | senha                     | senha                           | (não definir)                         |

Gere cada segredo com `openssl rand -base64 32`. `GET /api/saude` mostra o ambiente, o commit, se o banco responde
e quais variáveis obrigatórias faltam (sem valores).

Ainda não existem no código e entram com os módulos que precisarem deles, sempre com chave separada por ambiente:
Cloudflare R2 (um bucket por ambiente), Inngest (um app/ambiente por ambiente), Sentry (um projeto, `environment`
por ambiente) e o provedor de IA.

## Passo a passo da configuração (uma vez)

1. **Neon** (neon.com): criar os projetos `plugse-producao` e `plugse-homolog`, ambos Postgres 16+ e região
   AWS São Paulo. No `plugse-homolog`, renomear a branch principal para `homolog`.
2. **Vercel** (vercel.com), importando o repositório `PillarsSolution/plugse` duas vezes:
   - `plugse-homolog`: Root Directory `apps/web`; Production Branch `main`.
   - `plugse-producao`: Root Directory `apps/web`; Production Branch `producao`; em Git, desligar previews
     ("Ignored Build Step" já faz isso pelo script, mas desligar evita builds à toa).
3. **Integração Neon ↔ Vercel** no `plugse-homolog`: no Neon, Integrations → Vercel, escolher o projeto
   `plugse-homolog` dos dois lados, marcar "Preview" e "Production", marcar "Automatically delete obsolete
   Neon branches". No `plugse-producao`, colar à mão as duas URLs do Neon (pooled e direta) só em Production.
4. **Variáveis**: preencher a tabela acima em cada projeto (Settings → Environment Variables).
5. **Domínios**: em cada projeto, Settings → Domains, adicionar `homolog.plugse.com.br` (homolog) e
   `app.plugse.com.br` (produção). No DNS do `plugse.com.br`, criar os registros CNAME que a Vercel mostrar.
6. **Resend**: adicionar o domínio de envio (região São Paulo), criar os registros SPF/DKIM no DNS e gerar
   duas chaves: uma de produção e uma de teste.
7. **GitHub**: Settings → Environments → `producao`, com o Fernando como revisor obrigatório (se o plano da
   organização não oferecer revisores em repositório privado, a tag continua sendo o controle: só o Fernando cria tags).
8. **Dados de homologação**: automáticos no build (veja acima). Para recriar a Empresa Demo do zero, apague-a no banco e faça um redeploy.
9. **Primeira release**: criar a tag `v0.1.0` na `main` e aprovar o job; conferir `https://app.plugse.com.br/api/saude`.
10. **Backup**: fazer o teste de restauração de `runbooks/backup-e-restauracao.md` e registrar a data lá.
