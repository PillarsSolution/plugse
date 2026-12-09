# Abas

Há dois controles nesta família: as abas (`pl-tabs`), que trocam de seção dentro de uma página, e o seletor segmentado (`pl-seg`), que troca a visualização ou o filtro do mesmo conteúdo.

- **Abas:**
  - `div.pl-tabs[role=tablist]` com `button.pl-tab[role=tab]`.
  - A aba ativa recebe `aria-selected="true"` e um traço em `accent`.
  - A contagem opcional vai em `pl-tab__count`.
- **Seletor segmentado:**
  - `div.pl-seg` com botões `aria-pressed`.
  - Use para escolhas curtas e excludentes, como "Lista / Kanban" ou "Todos / Acima de 80%".
- Use no máximo 6 abas e rótulos de até duas palavras.
