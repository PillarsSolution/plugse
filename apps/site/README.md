# Site institucional (plugse.com.br)

Modelo funcional do site (issue #43): estrutura, textos e lista de espera. O estilo em `src/app/site.css`
é mínimo de propósito; o desenvolvimento visual é da equipe de design.

- Textos: `src/conteudo/site.ts` (fonte: doc "Site da Plugse: estrutura e textos (v1)").
- Preços dos planos: desligados (`PLANOS.mostrarPrecos = false`) até a decisão do Fernando.
- Privacidade e termos: rascunhos com campos `[DEFINIR]`, para revisão jurídica antes da produção.
- Não usa o banco, os módulos nem o `getOrgContext` do produto.

## Rodar

```bash
pnpm --filter @plugse/site dev   # http://localhost:3001
pnpm --filter @plugse/site test
```

## Lista de espera

Sem as variáveis abaixo (local e preview), o formulário valida e mostra sucesso, mas não envia nada.

| Variável                      | Para quê                                                                 |
| ----------------------------- | ------------------------------------------------------------------------ |
| `RESEND_API_KEY`              | Chave do Resend com acesso a contatos e envio (não reaproveite a do app) |
| `RESEND_SEGMENT_LISTA_ESPERA` | Id do segmento "Lista de espera" no Resend                               |
| `SITE_EMAIL_FROM`             | Remetente da confirmação (padrão `Plugse <ola@plugse.com.br>`)           |
| `LISTA_ESPERA_AVISO_PARA`     | E-mail que recebe o aviso de cada inscrição (opcional)                   |
| `APP_ENV`                     | `producao` só no ambiente Production; libera buscadores                  |

As respostas detalhadas (empresa, tamanho, plano) vão no aviso por e-mail; no Resend o contato guarda
nome, e-mail e o segmento. Nada disso vai para logs.

## Publicar (depois da aprovação do modelo)

1. Vercel, time Pllar: importar `PillarsSolution/plugse` como projeto `plugse-site`, Root Directory
   `apps/site`, Production Branch `main`.
2. Variáveis da tabela acima em Production.
3. Domínios `plugse.com.br` e `www.plugse.com.br` (www redireciona) e os registros na Cloudflare.
4. Antes de divulgar: e-mail que recebe respostas (`ola@` e `privacidade@`), textos jurídicos revisados.
