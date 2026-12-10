# Navegação lateral

Menu principal do app Plugse. No tema claro é branco (`surface`) com borda à direita e o logo colorido; no tema escuro fica em azul-noite com o logo negativo.

- **Estrutura:**
  - `nav.pl-nav`, com `pl-nav__logo`. Coloque as duas versões do logo, com as classes `pl-nav__logo-claro` (colorido) e `pl-nav__logo-escuro` (negativo): o CSS mostra a certa para o tema.
  - Grupos (`pl-nav__group`), cada um com rótulo `pl-nav__label`.
  - Itens (`a.pl-nav__item`), com ícone de contorno e texto.
  - Rodapé com o usuário e a empresa (`pl-nav__foot`).
- **Item ativo:** recebe `aria-current="page"`, com fundo neutro `surface-muted`, texto em negrito e ícone em `accent`.
- **Contador** (`pl-nav__badge`): pendências que pedem ação, como candidatos novos ou entrevistas de hoje. Não use para totais.
- **Itens sugeridos:** Início, Vagas, Banco de talentos, Agenda, Relatórios e Configurações.
- **Largura:** 248 px. No celular, a navegação vira um menu sobreposto, a cargo do app.
