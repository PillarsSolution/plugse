# Kanban

Quadro do funil de uma vaga: uma coluna por etapa, com os candidatos em cartões compactos.

- **Estrutura:**
  - `div.pl-board`
  - `section.pl-col`, que contém `header.pl-col__head`, os cartões compactos e `button.pl-col__add`
  - `header.pl-col__head` traz `h3.pl-col__title` e `span.pl-col__count`
- **Colunas:** têm 248 px de largura. O quadro rola na horizontal.
- **Contagem:** mostra o total da etapa, mesmo quando só parte dos cartões aparece.
- A etapa final usa `pl-col--done`, com o título em `success`.
- **Etapas sugeridas:** Triagem, Entrevista, Teste prático, Proposta e Contratado. Cada empresa pode renomear as etapas.
- **Arrastar e soltar:** fica a cargo do app. Durante o arraste, dê destaque à coluna de destino com a borda em `accent`.
