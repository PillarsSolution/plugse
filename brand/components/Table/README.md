# Tabela

Tabela de dados para listas longas, como candidatos de uma vaga, vagas da empresa e histórico.

- Envolva a `table.pl-table` em `.pl-table-wrap`, que cuida da borda, dos cantos e da rolagem. O cabeçalho fica fixo ao rolar.
- **Primeira coluna:** caixa de seleção (`pl-check`) para ações em lote. A linha selecionada recebe `aria-selected="true"`.
- **Pessoa:** use `pl-table__person`, com avatar pequeno, nome e uma linha de apoio.
- **Números e datas:** use `pl-num`, com alinhamento à direita e algarismos tabulares.
- **Estados:** use os selos e a compatibilidade. Não crie cores novas dentro da tabela.
