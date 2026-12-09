# Tela: vaga com candidatos

Tela de referência do app Plugse, que mostra como os componentes se combinam na tela mais usada do dia a dia: uma vaga e seus candidatos.

- **Navegação lateral** (`pl-nav`): fica à esquerda, com "Vagas" ativo.
- **Cabeçalho:** traz o caminho (Vagas / vaga), o título em `display` com o selo de status e a meta da vaga. As ações ficam à direita: a secundária ("Editar vaga") e a primária ("Divulgar em mais canais").
- **Números da vaga:** quatro blocos. O primeiro, **Alcance**, fica em `brand-deep` porque é a promessa da marca: plugar a vaga em milhares de pessoas.
- **Abas** (`pl-tabs`): Candidatos, Funil, Divulgação e Detalhes.
- **Lista:**
  - Busca, filtro por compatibilidade e alternância Lista/Kanban (`pl-seg`).
  - Tabela de candidatos (`pl-table`), ordenada pela compatibilidade.
- **Painel do candidato selecionado:**
  - A nota (`pl-match`).
  - "Por que combina", com até três motivos concretos.
  - Tags.
  - O histórico.
  - As ações "Reprovar" e "Avançar".
- **Largura de referência:** 1440 px. Abaixo de 1200 px, o painel vira uma gaveta sobreposta.
