# Cartão de candidato

Resume um candidato para uma vaga: quem é, quanto combina e por quê, com as próximas ações.

- **Completo** (`pl-cand`): na lista de candidatos e no topo do perfil. Ele tem:
  - avatar, nome e meta (cargo · cidade);
  - o bloco "Por que combina" (`pl-cand__why`);
  - tags;
  - compatibilidade;
  - ações (secundária "Ver perfil" e primária "Avançar").
- **Compacto** (`pl-cand pl-cand--compact`): dentro do kanban. Mostra só o avatar pequeno, o nome, a meta e a nota.
- **"Por que combina":** traz no máximo dois motivos concretos e verificáveis, em português do dia a dia. Nunca mostre só a nota.
- Nome e meta são cortados com reticências se não couberem.
- O consumidor fornece os dados e os eventos dos botões.
