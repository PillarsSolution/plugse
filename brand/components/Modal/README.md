# Modal

Janela sobre a página para confirmar uma ação importante ou coletar um dado rápido sem sair do contexto.

- **Estrutura:**
  - `.pl-scrim`, o fundo escurecido em `brand-navy`.
  - `.pl-modal[role=dialog][aria-modal=true]`, que contém `pl-modal__head` (título e fechar), `pl-modal__body` e `pl-modal__foot` (ações à direita, com a primária por último).
- **Título:** é uma pergunta direta sobre a ação ("Avançar Ana para Entrevista?").
- **Corpo:** explica o que vai acontecer em uma frase.
- **Botões:** use o verbo da ação ("Enviar convite"), e não "OK".
- **Comportamento** (a cargo do app):
  - Esc e o botão fechar cancelam.
  - O foco fica preso dentro do modal e volta para o elemento de origem ao fechar.
- **Ações destrutivas:** use o botão `pl-btn--danger`.
