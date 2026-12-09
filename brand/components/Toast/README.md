# Aviso

Aviso rápido (toast) que confirma uma ação ou traz uma novidade, sem interromper o trabalho.

- **Variações:**
  - `pl-toast--success`: algo deu certo.
  - `pl-toast--info`: novidade.
  - `pl-toast--danger`: algo foi desfeito ou falhou.
- O fundo é sempre `brand-deep`, nos dois temas, para se destacar da página.
- **Mensagem:** uma frase, no passado, sobre o que aconteceu ("Vaga publicada em 8 canais.").
- **Ação** (`pl-toast__action`, opcional): de preferência "Desfazer" ou "Ver".
- **Some sozinho** depois de 5 s, ou 8 s quando tem ação. Erros que exigem decisão vão em um modal, e não em um aviso.
- **Acessibilidade:** use `role="status"` para sucesso e informação, e `role="alert"` para erro.
