# Campo

Campo de formulário com rótulo, controle (texto, seleção ou busca) e dica ou mensagem de erro.

- **Estrutura:**
  - `label.pl-field`
  - `span.pl-field__label`
  - `span.pl-field__control`, que contém um `input` ou `select` e, opcionalmente, um ícone SVG
  - `span.pl-field__hint`
- **Borda:** em `ink-muted` (3:1 ou mais nos dois temas). No foco, a borda fica em `accent`, com anel suave.
- **Erro:** use `pl-field--error`. A dica vira a mensagem de erro, em `danger`. A mensagem diz como corrigir, e não só que está errado.
- O rótulo fica sempre visível. Não use o placeholder como rótulo.
