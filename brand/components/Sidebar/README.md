# Navegação lateral

Menu principal do app Plugse, em `brand-navy`, com o logo em negativo no topo.

- **Estrutura:**
  - `nav.pl-nav`, com `pl-nav__logo` (logo negativo).
  - Grupos (`pl-nav__group`), cada um com rótulo `pl-nav__label`.
  - Itens (`a.pl-nav__item`), com ícone de contorno e texto.
  - Rodapé com o usuário e a empresa (`pl-nav__foot`).
- **Item ativo:** recebe `aria-current="page"`, com fundo laranja translúcido e ícone em `brand-orange`.
- **Contador** (`pl-nav__badge`): pendências que pedem ação, como candidatos novos ou entrevistas de hoje. Não use para totais.
- **Itens sugeridos:** Início, Vagas, Banco de talentos, Agenda, Relatórios e Configurações.
- **Largura:** 248 px. No celular, a navegação vira um menu sobreposto, a cargo do app.
